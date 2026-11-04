CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"container_id" uuid NOT NULL,
	"shipper_id" uuid NOT NULL,
	"cargo_length" double precision,
	"cargo_width" double precision,
	"cargo_height" double precision,
	"cargo_weight_kg" double precision NOT NULL,
	"cargo_category" varchar(100),
	"instructions" text,
	"booked_cbm" double precision NOT NULL,
	"rate_per_cbm" numeric(12, 2) NOT NULL,
	"total_amount" numeric(12, 2) NOT NULL,
	"consignee_name" varchar(255),
	"consignee_company" varchar(255),
	"consignee_email" varchar(255),
	"consignee_phone" varchar(30),
	"status" varchar(30) NOT NULL,
	"hold_expires_at" timestamp,
	"delivery_code" varchar(10),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "containers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lsp_id" uuid NOT NULL,
	"origin_terminal" varchar(255) NOT NULL,
	"destination_terminal" varchar(255) NOT NULL,
	"container_type" varchar(20) NOT NULL,
	"departure_at" timestamp NOT NULL,
	"cutoff_at" timestamp NOT NULL,
	"container_length" double precision NOT NULL,
	"container_width" double precision NOT NULL,
	"container_height" double precision NOT NULL,
	"total_cbm" double precision NOT NULL,
	"available_cbm" double precision NOT NULL,
	"total_weight_kg" double precision NOT NULL,
	"available_weight_kg" double precision NOT NULL,
	"min_cbm_required" double precision NOT NULL,
	"price_per_cbm" numeric(12, 2) NOT NULL,
	"categories_allowed" text[],
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_verification_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_verification_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "lsp_profile" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"company_name" varchar(255),
	"company_address" text,
	"contact" varchar(30),
	"approval_status" varchar(20) DEFAULT 'PENDING' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shipper_profile" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"company_name" varchar(255),
	"company_address" text,
	"contact" varchar(30)
);
--> statement-breakpoint
CREATE TABLE "terminals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"city" varchar(100),
	"country" varchar(100),
	CONSTRAINT "terminals_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "transit_status" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"status" varchar(30) NOT NULL,
	"updated_by" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"role" varchar(20) NOT NULL,
	"refresh_token_hash" varchar(64),
	"email_verified_at" timestamp with time zone,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_container_id_containers_id_fk" FOREIGN KEY ("container_id") REFERENCES "public"."containers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_shipper_id_shipper_profile_user_id_fk" FOREIGN KEY ("shipper_id") REFERENCES "public"."shipper_profile"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "containers" ADD CONSTRAINT "containers_lsp_id_lsp_profile_user_id_fk" FOREIGN KEY ("lsp_id") REFERENCES "public"."lsp_profile"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "containers" ADD CONSTRAINT "containers_origin_terminal_terminals_name_fk" FOREIGN KEY ("origin_terminal") REFERENCES "public"."terminals"("name") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "containers" ADD CONSTRAINT "containers_destination_terminal_terminals_name_fk" FOREIGN KEY ("destination_terminal") REFERENCES "public"."terminals"("name") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lsp_profile" ADD CONSTRAINT "lsp_profile_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipper_profile" ADD CONSTRAINT "shipper_profile_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transit_status" ADD CONSTRAINT "transit_status_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transit_status" ADD CONSTRAINT "transit_status_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_container_idx" ON "bookings" USING btree ("container_id");--> statement-breakpoint
CREATE INDEX "bookings_shipper_idx" ON "bookings" USING btree ("shipper_id");--> statement-breakpoint
CREATE INDEX "bookings_status_hold_idx" ON "bookings" USING btree ("status","hold_expires_at");--> statement-breakpoint
CREATE INDEX "chat_booking_idx" ON "chat_messages" USING btree ("booking_id","created_at");--> statement-breakpoint
CREATE INDEX "containers_search_idx" ON "containers" USING btree ("origin_terminal","destination_terminal","departure_at");--> statement-breakpoint
CREATE INDEX "containers_lsp_idx" ON "containers" USING btree ("lsp_id");--> statement-breakpoint
CREATE INDEX "email_verif_user_idx" ON "email_verification_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transit_booking_idx" ON "transit_status" USING btree ("booking_id");