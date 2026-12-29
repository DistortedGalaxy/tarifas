CREATE TABLE "mate_asks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_id" uuid NOT NULL,
	"cab" integer NOT NULL,
	"city" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_id" uuid NOT NULL,
	"to_id" uuid NOT NULL,
	"state" text NOT NULL,
	"city" text NOT NULL,
	"from_cab" integer NOT NULL,
	"to_cab" integer NOT NULL,
	"from_says" text,
	"to_says" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"since" timestamp with time zone,
	"as_id" uuid
);
--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "shy" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "mate_asks" ADD CONSTRAINT "mate_asks_from_id_players_id_fk" FOREIGN KEY ("from_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mates" ADD CONSTRAINT "mates_from_id_players_id_fk" FOREIGN KEY ("from_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mates" ADD CONSTRAINT "mates_to_id_players_id_fk" FOREIGN KEY ("to_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mates" ADD CONSTRAINT "mates_as_id_mates_id_fk" FOREIGN KEY ("as_id") REFERENCES "public"."mates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mate_asks_from" ON "mate_asks" USING btree ("from_id","at");--> statement-breakpoint
CREATE UNIQUE INDEX "mates_pair" ON "mates" USING btree ("from_id","to_id");--> statement-breakpoint
CREATE INDEX "mates_to" ON "mates" USING btree ("to_id");--> statement-breakpoint
CREATE INDEX "mates_as" ON "mates" USING btree ("as_id");