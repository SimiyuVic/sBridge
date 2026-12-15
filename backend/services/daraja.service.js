// The purpose of this file is to
// Read the Daraja credentials from .env.
// Encode the consumer key and consumer secret.
// Send a request to Safaricom's OAuth endpoint.
// Return the access token 
// Report an error if authentication fails.
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const BASE_URL = process.env.DARAJA_BASE_URL;



export async function getAccessToken() {

  const consumerKey = process.env.DARAJA_CONSUMER_KEY;   // Your application's username (identifies your app to Daraja).
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;  // Your application's password (used together with the Consumer Key for authentication).
  if (!consumerKey || !consumerSecret || !BASE_URL) {
    throw new Error("Daraja environment variables are missing");
  }

  // Combine the Consumer Key and Consumer Secret into one string,
  // separated by a colon (:), then encode the string into Base64 format.
  // Daraja requires these encoded credentials when requesting an access token.
  const credentials = Buffer
    .from(`${consumerKey}:${consumerSecret}`)
    .toString("base64");

  try {
    // Send a GET request to Daraja's OAuth endpoint to generate an access token.
    const response = await axios.get(
      `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
      {
        // Send the Base64-encoded Consumer Key and Consumer Secret
        // using Basic Authentication to verify our application.
        // Tell Daraja that we expect the response in JSON format.
        headers: {
          Authorization: `Basic ${credentials}`,
          Accept: "application/json"
        }
      }
    );

    const data = response.data;
   // console.log(data);

    if (!data.access_token) {
      console.error("Daraja authentication error:", data);
      throw new Error("Daraja authentication failed");
    }

    return data.access_token;
  } catch (error) {
    // Axios captures HTTP error statuses (like 400, 401, 500) here
    console.error("Daraja authentication error:", error.response?.data || error.message);
    throw new Error("Daraja authentication failed");
  }
}


// Reads the fee from .env: the backend decides the amount. 
// The frontend cannot choose a cheaper amount by changing its request.
// Normalizes the phone number: for example, 0712345678 becomes 254712345678.
// Creates the password and timestamp: these are required by the STK Push API.
// Gets an access token: it reuses our already-working getAccessToken() function.
// Sends the STK Push request: Daraja receives the phone number, amount and callback URL.
// Returns Daraja's response: the controller will use this to inform the frontend that the request was accepted.

export async function initiateStkPush({ phoneNumber, jobId, amount: amountOverride, purpose = "job_posting" }) {
  const amount = Number(amountOverride || process.env.JOB_POSTING_FEE);
  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  const callbackUrl = process.env.DARAJA_CALLBACK_URL;

  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error(purpose === "ai_subscription"
      ? "Invalid AI subscription fee in .env"
      : "Invalid job posting fee in .env");
  }


  const missingConfig = [];

  if (!shortcode) missingConfig.push("DARAJA_SHORTCODE");
  if (!passkey) missingConfig.push("DARAJA_PASSKEY");
  if (!callbackUrl) missingConfig.push("DARAJA_CALLBACK_URL");
  if (!BASE_URL) missingConfig.push("DARAJA_BASE_URL");

  //based on the configs that are to be checked
  if (missingConfig.length > 0) {
    console.error("Missing Daraja configuration:", missingConfig); 
    throw new Error("Missing Daraja STK Push configuration");
  }


  // Normalize the Kenyan phone number.
  let phone = String(phoneNumber).replace(/\s+/g, ""); // Convert the phone number to a string and remove all spaces.

  if (phone.startsWith("+")) {
    phone = phone.slice(1); // Remove the leading + sign from the phone number.
  }

  if (phone.startsWith("0")) {
    phone = "254" + phone.slice(1); // Replace the leading 0 with Kenya's country code (254).
  }

  if (!/^254[17]\d{8}$/.test(phone)) {
    throw new Error("Enter a valid Kenyan M-Pesa number"); // Validate that the number follows the Kenyan M-Pesa phone number format.
  }

  // Daraja requires the timestamp in Nairobi time.
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  // Extract a specific date or time component from the formatted parts.
  const getPart = (type) =>
    parts.find((part) => part.type === type).value;

  // Combine the date and time components into the timestamp format required by Daraja (YYYYMMDDHHmmss).
  const timestamp =
    getPart("year") +
    getPart("month") +
    getPart("day") +
    getPart("hour") +
    getPart("minute") +
    getPart("second");

  // Combine the Business Shortcode, Passkey, and Timestamp, then encode them into Base64.
  const password = Buffer
    .from(`${shortcode}${passkey}${timestamp}`)
    .toString("base64");

  // Generate an OAuth access token required to authenticate requests to Daraja.
  const accessToken = await getAccessToken();

  // Prepare the payment details in the format expected by Daraja's STK Push API.
  const payload = {
    BusinessShortCode: shortcode, // Your registered M-Pesa PayBill or Till Business Shortcode.
    Password: password, // Base64-encoded password generated using the shortcode, passkey, and timestamp.
    Timestamp: timestamp, // Current Nairobi date and time used to generate the password.
    TransactionType: "CustomerPayBillOnline", // Specify that the transaction is a customer-to-business PayBill payment.
    Amount: amount, // The amount of money the customer is required to pay.
    PartyA: phone, // The customer's M-Pesa phone number initiating the payment.
    PartyB: shortcode, // The business shortcode receiving the payment.
    PhoneNumber: phone, // The phone number that will receive the STK Push prompt.
    CallBackURL: callbackUrl, // The URL Daraja will send the transaction result to.
    AccountReference: purpose === "ai_subscription"
      ? `AI${String(jobId).slice(-8)}`
      : `JOB${String(jobId).slice(-8)}`,
    TransactionDesc: purpose === "ai_subscription"
      ? "SkillBridge AI subscription"
      : "SkillBridge job posting"
  };

  // Send a POST request to Daraja's STK Push endpoint to initiate the payment.
  const response = await fetch(
    `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`, // Attach the OAuth access token for authentication.
        "Content-Type": "application/json" // Specify that the request body contains JSON data.
      },
      body: JSON.stringify(payload) // Convert the payment payload into a JSON string.
    }
  );

   // console.log(response);

  // Convert Daraja's JSON response into a JavaScript object.
  const data = await response.json();

  //console.log(data);

  // console.log(data.CheckoutRequestID);
  // console.log(data.MerchantRequestID);

  // Check whether the HTTP request and Daraja's STK Push initiation were successful.
  if (!response.ok || data.ResponseCode !== "0") {
    console.error("Daraja STK Push error:", data); // Log the error details returned by Daraja.
    throw new Error("Could not initiate M-Pesa payment"); // Stop execution if the payment request failed.
  }

  // Return Daraja's response containing details such as the CheckoutRequestID and MerchantRequestID.
  return data;
}

export async function queryStkPushStatus({ checkoutRequestId }) {
  if (!checkoutRequestId) {
    throw new Error("CheckoutRequestID is required");
  }

  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  if (!shortcode || !passkey || !BASE_URL) {
    throw new Error("Missing Daraja STK query configuration");
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());
  const getPart = (type) => parts.find((part) => part.type === type)?.value;
  const timestamp =
    getPart("year") +
    getPart("month") +
    getPart("day") +
    getPart("hour") +
    getPart("minute") +
    getPart("second");
  const password = Buffer
    .from(`${shortcode}${passkey}${timestamp}`)
    .toString("base64");
  const accessToken = await getAccessToken();

  const response = await fetch(
    `${BASE_URL}/mpesa/stkpushquery/v1/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId
      })
    }
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.errorMessage || "Daraja status query failed");
  }
  return data;
}