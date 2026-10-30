import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getErrorMessage } from "../api/api.js";
import { loginUser, logoutUser } from "../features/auth/api/auth.api.js";
import { getProfile } from "../features/profile/api/profile.api.js";

export const fetchUser = createAsyncThunk("auth/fetchUser", async (_, { rejectWithValue }) => {
  try {
    return await getProfile();
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const login = createAsyncThunk("auth/login", async (credentials, { rejectWithValue }) => {
  try {
    await loginUser(credentials);
    return await getProfile();
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const logout = createAsyncThunk("auth/logout", async () => {
  try {
    await logoutUser();
  } catch(err) {
    console.log("authSlice", err)
  }
});

const initialState = {
  user: null,          
  initializing: true,  
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearUser: (state) => {
      state.user = null;
      state.initializing = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.initializing = false;
      })
      .addCase(fetchUser.rejected, (state) => {
        state.user = null;
        state.initializing = false;
      })
      .addCase(login.fulfilled, (state, action) => {
        console.log("login.fulfilled payload:", action.payload);
        state.user = action.payload;
        state.initializing = false;

        // const userData = action.payload.data ?? action.payload;
        // state.user = userData;
        // localStorage.setItem("user", JSON.stringify(state.user));
        
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        localStorage.removeItem("user");
      });
  },
});

export const { clearUser } = authSlice.actions;
export default authSlice.reducer;

export const selectUser = (state) => {
  console.log("Entire Redux State:", state);
  return state.auth?.user;
};
console.log(selectUser)
export const selectIsLoggedIn = (state) => Boolean(state.auth.user);
export const selectInitializing = (state) => state.auth.initializing;