import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users , lspProfile, shipperProfile ,emailVerificationTokens} from "../db/schema.js";
import { ApiError } from "../utils/api-error.js";
import {AvailableUserRoles, UserRolesEnum} from '../utils/constants.js';


const profileTable = (role)=> role == UserRolesEnum.LSP? lspProfile : shipperProfile;

const EDITABLE_FIELDS = {
    companyName: 255,
    companyAddress: 5000,
    contact: 30
}

export const isProfileComplete = (p)=> Boolean(
    p.companyName?.trim() && p.companyAddress?.trim() && p.contact?.trim()
)

export async function updateProfile(id, role, body={}){
    const changes = {};

    for(const key of Object.keys(EDITABLE_FIELDS)){
        const value = body[key];
        if(value == undefined){
            continue;
        }

        if(typeof value !== "string" || value.trim() == ""){
            throw new ApiError(400, `${key} cannot be empty`)
        }

        if (value.trim().length > EDITABLE_FIELDS[key]) {
            throw httpError(400, `${key} is too long`);
        }
        changes[key] = value.trim();
    }

    if (Object.keys(changes).length === 0) {
        throw new ApiError(400, "No profile fields to update");
    }

    const table = profileTable(role)
    const [updated] = await db
        .update(table)
        .set(changes)
        .where(eq(table.userId, id))
        .returning()

    if(!updated){
        throw new ApiError(404, "Profile not found")
    }

    return {...updated, profileComplete: isProfileComplete(updated)}
}

export async function getProfile(id, role){
    // console.log("userid: ",id)
    // console.log("userrole:", role)
    const [user] = await db
        .select({ name: users.name, email: users.email, role: users.role })
        .from(users)
        .where(eq(users.id, id))
    
        if(!user){
            throw new ApiError(404, "User not found")
        }

    const table = profileTable(role)
    const [profile] = await db.select().from(table).where(eq(table.userId, id));
 
    if(!user){
        throw new ApiError(404, "Profile not found")
    }

    const {userId: _ignore, ...profileDetails} = profile

    return {
        ...user,
        ...profileDetails,
        profileComplete: isProfileComplete(profile)
    }

}
