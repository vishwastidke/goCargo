import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getErrorMessage } from '../api/api.js';
import { loginUser, logoutUser } from '../features/auth/api/auth.api.js';
import { getProfile } from '../features/profile/api/profile.api.js';
import api from '../api/api.js';
export const fetchUser = createAsyncThunk('auth/fetchUser', async (_, { rejectWithValue }) => {
  try {
    return await getProfile();
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    await loginUser(credentials);
    return await getProfile();
  } catch (error) {
    console.log('debugslice', error);
    return rejectWithValue(getErrorMessage(error));
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    await logoutUser();
  } catch (err) {
    console.log('authSlice', err);
  }
});

export const demoLogin = createAsyncThunk('auth/demoLogin', async (role, { rejectWithValue }) => {
  try {
    const response = await api.post('/demo/login', { role });
    return await getProfile();
  } catch (err) {
    return rejectWithValue(err.response?.data || 'Demo login failed');
  }
});

const initialState = {
  user: null,
  initializing: true,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
    },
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
        state.user = action.payload;
        state.initializing = false;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        localStorage.removeItem('user');
      })
      .addCase(demoLogin.fulfilled, (state, action) => {
        state.user = action.payload; // same state update as login.fulfilled
      });
  },
});

export const { clearUser, setUser } = authSlice.actions;
export default authSlice.reducer;

export const selectUser = (state) => {
  return state.auth?.user;
};

export const selectIsLoggedIn = (state) => Boolean(state.auth.user);
export const selectInitializing = (state) => state.auth.initializing;
