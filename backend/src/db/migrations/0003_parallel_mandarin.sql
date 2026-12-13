ALTER TABLE "transit_status" DROP CONSTRAINT "transit_status_valid";--> statement-breakpoint
ALTER TABLE "transit_status" ALTER COLUMN "updated_by" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "transit_status" ADD CONSTRAINT "transit_status_valid" CHECK ("transit_status"."status" in ('GATE_IN','DISPATCHED','IN_TRANSIT','ARRIVED','DESTUFFED','DELIVERED'));