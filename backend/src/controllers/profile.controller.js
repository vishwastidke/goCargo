import { ApiError } from "../utils/api-error.js";
import {ApiResponse} from '../utils/api-response.js';
import {asyncHandler} from '../utils/async-handler.js';
import { getProfile, updateProfile } from "../services/profile.services.js";

const updateProfileController = asyncHandler(async (req, res)=>{
    const {id, role} = req.user

    const {companyName, companyAddress, contact} = req.body

    const profile = await updateProfile(id, role, {
        companyName,
        companyAddress,
        contact
    })

    if(!profile){
        throw new ApiError(404, "Cannot update profile")
    }

    return res.status(200)
              .json(new ApiResponse(200,
                {
                    data: profile
                },
                "Profile fetched successfuly"
              ))

})

const getProfileController = asyncHandler(async (req, res)=>{
    const {id, role} = req.user;

    const profile = await getProfile(id, role);

    if(!profile){
        throw new ApiError(404, "Profile not found")
    }

    return res.status(200)
              .json(new ApiResponse(200,
                {
                    data: profile
                },
                "Profile fetched successfuly"
              ))
})

export {updateProfileController, getProfileController}