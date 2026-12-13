//This controller will handle the Daraja authentication test endpoint.
//  It  calls the service instead of containing the authentication code itself.
import { getAccessToken } from "../services/daraja.service.js";

export const darajaAuth = async (req, res) => {
  try {
    const token = await getAccessToken();

    return res.status(200).json({
      success: true,
      message: "Successfully authenticated with Daraja sandbox",
      tokenReceived: Boolean(token)

      //We only need to confirm that a token was received. 
      // We deliberately do not send the actual token to the browser because 
      // it is a credential that should remain on the backend.
    });
  } catch (error) {
    console.error("Daraja authentication failed:", error.message);

    return res.status(502).json({
      success: false,
      message: "Could not authenticate with Daraja"
    });
  }
};

