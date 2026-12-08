import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getAllUsers, getUserMembers, approveMember } from '../../api/adminApi';

export const getAllUsersThunk = createAsyncThunk(
    'admin/getAllUsers',
    async (_, { rejectWithValue }) => {
        try {
            const response = await getAllUsers();
            return response;
        } catch (error) {
            return rejectWithValue(error);
        }
    }
);

export const getUserMembersThunk = createAsyncThunk(
    'admin/getUserMembers',
    async (userId, { rejectWithValue }) => {
        try {
            const response = await getUserMembers(userId);
            return response;
        } catch (error) {
            return rejectWithValue(error);
        }
    }
);

export const approveMemberThunk = createAsyncThunk(
    'admin/approveMember',
    async (memberId, { rejectWithValue }) => {
        try {
            const response = await approveMember(memberId);
            return response;
        } catch (error) {
            return rejectWithValue(error);
        }
    }
);

const adminSlice = createSlice({
    name: 'admin',
    initialState: {
        users: [],
        totalUsers: 0,
        selectedUser: null,
        selectedUserMembers: [],
        totalMembers: 0,
        loading: false,
        membersLoading: false,
        error: null,
        membersError: null,
        approvalLoading: false,
        approvalError: null,
        approvingIds: [],
    },
    reducers: {
        clearAdminData: (state) => {
            state.users = [];
            state.totalUsers = 0;
            state.selectedUser = null;
            state.selectedUserMembers = [];
            state.totalMembers = 0;
            state.error = null;
            state.membersError = null;
        },
        setSelectedUser: (state, action) => {
            state.selectedUser = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getAllUsersThunk.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getAllUsersThunk.fulfilled, (state, action) => {
                state.loading = false;
                state.users = action.payload.userArray;
                state.totalUsers = action.payload.totalUsers;
            })
            .addCase(getAllUsersThunk.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(getUserMembersThunk.pending, (state) => {
                state.membersLoading = true;
                state.membersError = null;
            })
            .addCase(getUserMembersThunk.fulfilled, (state, action) => {
                state.membersLoading = false;
                state.selectedUserMembers = action.payload.members;
                state.totalMembers = action.payload.totalMembers;
            })
            .addCase(getUserMembersThunk.rejected, (state, action) => {
                state.membersLoading = false;
                state.membersError = action.payload;
            })
            .addCase(approveMemberThunk.pending, (state, action) => {
                state.approvalLoading = true;
                state.approvalError = null;
                state.approvingIds = [...(state.approvingIds || []), action.meta.arg];
            })
            .addCase(approveMemberThunk.fulfilled, (state, action) => {
                state.approvingIds = (state.approvingIds || []).filter((id) => id !== action.meta.arg);
                state.approvalLoading = state.approvingIds.length > 0;
                const { _id, isApproved } = action.payload.member;
                state.selectedUserMembers = (state.selectedUserMembers || []).map(member =>
                    member._id === _id ? { ...member, isApproved } : member
                );
                // Keep the dashboard data in step so charts and tables update immediately
                state.users = (state.users || []).map(user => ({
                    ...user,
                    members: (user.members || []).map(member =>
                        member._id === _id ? { ...member, isApproved } : member
                    ),
                }));
            })
            .addCase(approveMemberThunk.rejected, (state, action) => {
                state.approvingIds = (state.approvingIds || []).filter((id) => id !== action.meta.arg);
                state.approvalLoading = state.approvingIds.length > 0;
                state.approvalError = action.payload;
            });
    },
});

export const { clearAdminData, setSelectedUser } = adminSlice.actions;
export default adminSlice.reducer; 