DROP INDEX "transit_booking_idx";--> statement-breakpoint
ALTER TABLE "bookings" ALTER COLUMN "hold_expires_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "containers" ALTER COLUMN "departure_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "containers" ALTER COLUMN "cutoff_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "transit_status" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "transit_status" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "hold_extended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "delivery_code_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "delivery_locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "containers" ADD COLUMN "estimated_arrival_at" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "transit_status" ADD COLUMN "source" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "transit_status" ADD COLUMN "occurred_at" timestamp with time zone NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_one_held_per_shipper_container" ON "bookings" USING btree ("shipper_id","container_id") WHERE "bookings"."status" = 'HELD';--> statement-breakpoint
CREATE UNIQUE INDEX "transit_booking_status_uq" ON "transit_status" USING btree ("booking_id","status");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_status_valid" CHECK ("bookings"."status" in ('held','confirmed','cargo_verrfied','in_transit','delivered','expired'));--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_cbm_positive" CHECK ("bookings"."booked_cbm" > 0);--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_weight_positive" CHECK ("bookings"."cargo_weight_kg" > 0);--> statement-breakpoint
ALTER TABLE "containers" ADD CONSTRAINT "containers_cbm_range" CHECK ("containers"."available_cbm" >= 0 and "containers"."available_cbm" <= "containers"."total_cbm");--> statement-breakpoint
ALTER TABLE "containers" ADD CONSTRAINT "containers_weight_range" CHECK ("containers"."available_weight_kg" >= 0 and "containers"."available_weight_kg" <= "containers"."total_weight_kg");--> statement-breakpoint
ALTER TABLE "containers" ADD CONSTRAINT "containers_arrival_after_departure" CHECK ("containers"."estimated_arrival_at" > "containers"."departure_at");--> statement-breakpoint
ALTER TABLE "transit_status" ADD CONSTRAINT "transit_status_valid" CHECK ("transit_status"."status" in ('gate_in','dispatched','in_transit','arrived','destuffed','delivered'));--> statement-breakpoint
ALTER TABLE "transit_status" ADD CONSTRAINT "transit_source_valid" CHECK ("transit_status"."source" in ('SYSTEM','LSP'));