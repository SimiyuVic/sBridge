import express from "express";
import { darajaAuth } from "../controllers/daraja.controller.js";

const router = express.Router();

//auth
router.get("/test-auth", darajaAuth); 


export default router;