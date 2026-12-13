import { createSlice } from "@reduxjs/toolkit";

const prodSlice = createSlice({
    name: "prod",
    initialState: {
        link: "http://localhost:4002"
    }
});

export default prodSlice.reducer;