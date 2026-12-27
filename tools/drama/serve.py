"""Runs Fish Audio Drama 3 on a graphics card that we rent, for the trial next to ElevenLabs (lib/talk/drama.ts). This is what the rented machine starts, in place of a shell:
  image    zhaochenyang20/sglang-omni:dev, at least 80 GB of disk, port 8000/http, an RTX 5090 or another card of the same kind with 32 GB
  command  bash -c 'curl -fsSL $FROM/serve.py -o /serve.py && exec python3 -u /serve.py'
  env      FROM   where this folder is, with the commit: https://raw.githubusercontent.com/christosporios/tarifas/<commit>/tools/drama
           LOCK   sha256 of the key that the game has to say to be let in. The key itself only the game knows (change_settings, other_voice_at)
           UNTIL  when it deletes itself, for it costs money by the hour: 2026-12-30T01:00:00Z
           SGLANG_OMNI_AUTO_CLONE  0, for the image would fetch the newest version of the server, and this takes one that was measured
The model has no lock of its own, so it only listens inside, and this lets in whoever knows the key. It gives the model our four voices (voices/), says that it is well only once each of them has spoken, and starts it anew when it breaks or hangs. It writes down no words, only numbers."""
import asyncio, ctypes, datetime, hashlib, hmac, json, os, shutil, sys, time, urllib.request

import aiohttp
from aiohttp import web

FROM, LOCK, UNTIL = os.environ['FROM'], os.environ['LOCK'], datetime.datetime.fromisoformat(os.environ['UNTIL'].replace('Z', '+00:00')).timestamp()
INSIDE = 'http://127.0.0.1:8001'
# The commit at which its makers measured this very card: 74 ms until the first sound, 109 ms with eight at once
SOURCE, COMMIT, THERE = 'https://github.com/sgl-project/sglang-omni', 'ff017c8915e6afd106e4e92b8112496f76a2a4a9', '/model'
# The image holds everything that this commit needs, down to the prepared kernels, in /opt/sglang. An environment of our own would load 8 GB once more, on a line that may bring 10 MB a second (27 December 2026), so the model comes down meanwhile
SETUP = f'''set -e
[ -e {THERE}/ready ] && exit
export HF_XET_HIGH_PERFORMANCE=1
/opt/sglang/bin/hf download -q fishaudio/drama-3-int4 > /dev/null &
rm -rf {THERE} && git init -q {THERE} && cd {THERE}
git fetch -q --depth 1 {SOURCE} {COMMIT} && git checkout -q FETCH_HEAD
uv pip install -q --python /opt/sglang/bin/python --prerelease=allow -e '.[fishaudio]'
wait $!
touch ready'''
MODEL = ['/opt/sglang/bin/sgl-omni', 'serve', '--model-path', 'fishaudio/drama-3-int4', '--config', 'examples/configs/drama3_tts_rtx5090.yaml', '--host', '127.0.0.1', '--port', '8001', '--log-level', 'warning']
OPEN = {('POST', '/v1/audio/speech'), ('GET', '/v1/audio/voices'), ('POST', '/v1/audio/voices')}
if len(LOCK) != 64:
    sys.exit('LOCK is no sha256')

state = {'well': False, 'doing': '', 'since': time.time(), 'starts': 0, 'asked': 0, 'failed': 0, 'first': []}


def say(*what):
    print(time.strftime('%H:%M:%S'), *what, flush=True)


def gone():
    """Deletes this machine. A container that only ends is started again, and goes on costing."""
    pod, key = os.environ.get('RUNPOD_POD_ID', ''), os.environ.get('RUNPOD_API_KEY', '')
    ways = [
        ('https://rest.runpod.io/v1/pods/' + pod, 'DELETE', None),
        ('https://api.runpod.io/graphql', 'POST', json.dumps({'query': 'mutation { podTerminate(input: { podId: "%s" }) }' % pod}).encode()),
    ]
    for url, method, body in ways:
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, body, {'authorization': 'Bearer ' + key, 'content-type': 'application/json', 'user-agent': 'curl/8'}, method=method), timeout=30)
            say('time is up:', method, r.status, r.read(200))
        except Exception as e:
            say('time is up, but', method, 'failed:', e)
    if shutil.which('runpodctl'):
        os.system('runpodctl remove pod ' + pod)


def broken():
    """Whether the card computes at all: on 27 December 2026 we got one that nvidia-smi showed as well and that nothing could use, and it would have loaded 24 GB before anybody saw it."""
    try:
        return ctypes.CDLL('libcuda.so.1').cuInit(0)
    except OSError as e:
        return str(e)


async def watch(app):
    """The model, from the first download to the last second."""
    while time.time() < UNTIL:
        if why := broken():
            state['doing'] = f'the card is broken ({why}): take another machine'
            say(state['doing'])
            await asyncio.sleep(60)
            continue
        state.update(well=False, doing='installs', since=time.time(), starts=state['starts'] + 1)
        setup = await asyncio.create_subprocess_exec('bash', '-c', SETUP)
        if await setup.wait():
            say('it cannot be installed')
            await asyncio.sleep(60)
            continue
        say(f'installed after {time.time() - state["since"]:.0f} s')
        state['doing'] = 'loads the model'
        model = await asyncio.create_subprocess_exec(*MODEL, cwd=THERE, env={**os.environ, 'RUNPOD_API_KEY': ''})
        ready = asyncio.create_task(teach(app, model))
        end = asyncio.create_task(model.wait())
        await asyncio.wait([end], timeout=max(0, UNTIL - time.time()))
        ready.cancel()
        state['well'] = False
        if end.done():
            say('the model has ended:', model.returncode)
            await asyncio.sleep(5)
        else:
            model.kill()
    while True:
        await asyncio.to_thread(gone)
        await asyncio.sleep(300)


async def teach(app, model):
    """Waits until the model answers, gives it the voices, and lets each say something, for the first line is slow. After that it asks for a word now and then: one that hangs is ended, and started anew."""
    http = app['http']

    async def speak(name):
        t = time.time()
        async with http.post(INSIDE + '/v1/audio/speech', json={'input': 'Καλησπέρα σας, στο κέντρο παρακαλώ.', 'voice': name, 'stream': True, 'response_format': 'pcm', 'sample_rate': 24000}) as r:
            r.raise_for_status()
            size = len(await r.content.readany())
            first = time.time() - t
            size += len(await r.read())
        return f'{name}: first sound after {first * 1000:.0f} ms, {size / 48000:.1f} s in {time.time() - t:.2f} s'

    try:
        while True:
            try:
                async with http.get(INSIDE + '/health') as r:
                    if r.status == 200:
                        break
            except aiohttp.ClientError:
                pass
            await asyncio.sleep(3)
        async with http.get(FROM + '/voices/voices.json') as r:
            voices = json.loads(await r.text())
        for name, text in voices.items():
            async with http.get(f'{FROM}/voices/{name}.flac') as r:
                r.raise_for_status()
                sound = await r.read()
            form = aiohttp.FormData({'name': name, 'consent': 'invented by the model itself', 'ref_text': text})
            form.add_field('audio_sample', sound, filename=name + '.flac', content_type='audio/flac')
            async with http.post(INSIDE + '/v1/audio/voices', data=form) as r:
                if r.status >= 300:
                    raise RuntimeError(f'{name}: {r.status} {(await r.text())[:300]}')
        for name in [*voices, *voices]:
            say(await speak(name))
        state.update(well=True, doing='speaks')
        say(f'ready after {time.time() - state["since"]:.0f} s')
        missed = 0
        while missed < 3:
            await asyncio.sleep(30 if not missed else 2)
            try:
                await asyncio.wait_for(speak(name), 10)
                missed = 0
            except (aiohttp.ClientError, asyncio.TimeoutError):
                missed += 1
        say('it hangs')
        model.kill()
    except asyncio.CancelledError:
        raise
    except Exception as e:
        say('no voices:', repr(e))
        await asyncio.sleep(20)
        model.kill()


async def health(_):
    last = sorted(state['first'])
    of = lambda part: round(last[int(len(last) * part)] * 1000) if last else None
    return web.json_response({**{k: state[k] for k in ('well', 'doing', 'starts', 'asked', 'failed')}, 'up': round(time.time() - state['since']), 'left': round(UNTIL - time.time()), 'first_ms': {'half': of(0.5), 'ninety': of(0.9)}}, status=200 if state['well'] else 503)


async def through(request):
    said = request.headers.get('authorization', '').removeprefix('Bearer ')
    if not hmac.compare_digest(hashlib.sha256(said.encode()).hexdigest(), LOCK):
        return web.Response(status=401)
    if (request.method, request.path) not in OPEN:
        return web.Response(status=404)
    if not state['well']:
        return web.Response(status=503)
    out, t, speaks = None, time.time(), request.path.endswith('/speech')
    state['asked'] += speaks
    try:
        body, kind = await request.read(), request.headers.get('content-type', '')
        async with request.app['http'].request(request.method, INSIDE + request.path, data=body or None, headers={'content-type': kind} if kind else None) as r:
            out = web.StreamResponse(status=r.status, headers={'content-type': r.headers.get('content-type', 'application/octet-stream'), 'cache-control': 'no-store', 'x-accel-buffering': 'no'})
            state['failed'] += speaks and r.status >= 400
            await out.prepare(request)
            async for bit in r.content.iter_any():
                if t and speaks:
                    state['first'] = [*state['first'][-499:], time.time() - t]
                    t = 0
                await out.write(bit)
            await out.write_eof()
            return out
    except (aiohttp.ClientError, ConnectionResetError) as e:
        if request.transport is None or request.transport.is_closing():
            return out or web.Response(status=499)  # they talked over it: that also ends the line in the model
        state['failed'] += speaks
        say('broke:', type(e).__name__)
        if out is None:
            return web.Response(status=502)
        request.transport.close()  # half a line may not look like a whole one
        return out


async def main():
    app = web.Application(client_max_size=12 * 2**20)
    app['http'] = aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=120, sock_connect=5), connector=aiohttp.TCPConnector(limit=0))
    app.router.add_get('/health', health)
    app.router.add_route('*', '/{all:.*}', through)
    runner = web.AppRunner(app, access_log=None, handler_cancellation=True)
    await runner.setup()
    await web.TCPSite(runner, '0.0.0.0', 8000).start()
    say('can end itself:', bool(os.environ.get('RUNPOD_API_KEY')), 'until', datetime.datetime.fromtimestamp(UNTIL, datetime.timezone.utc))
    await watch(app)


asyncio.run(main())
