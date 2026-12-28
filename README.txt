EMPLOYEE INVENTORY EXTERNAL DASHBOARD – VERCEL + KISSFLOW

PROJECT CONTENTS
- index.html, style.css: existing dashboard interface and styling.
- script.js: submits requests to /api/inventory-request. A local browser copy is saved only after the API reports success.
- api/inventory-request.js: Vercel serverless function that validates and forwards request JSON to Kissflow.
- vercel.json: Vercel configuration.

DEPLOYMENT
1. Upload the contents of this folder to the root of a GitHub repository. Keep api/inventory-request.js inside the api folder.
2. Import the repository into Vercel and deploy.
3. In Vercel Project Settings > Environment Variables, add a Secret variable: KISSFLOW_WEBHOOK_URL. Set its value to the Kissflow Catch a webhook (POST) URL. Select Production (and Preview/Development if needed).
4. Redeploy after adding or changing the variable.
5. Submit a test request and inspect the Vercel function logs and Kissflow integration run history.

KISSFLOW MAPPING
The API forwards this JSON schema to the webhook: requestId, requestDate, requestedBy, department, productName, requestedQuantity, fulfillmentLocation, requestPriority, requestStatus, inventoryManager, approvalTimestamp, cancellationReason, submittedAt. Configure the Kissflow integration's Create and submit a new item action to map these incoming keys to the matching fields in your Inventory Management Process. The process field names and dropdown values must match your actual Kissflow form.

IMPORTANT
- The request status is fixed to Pending in the frontend payload; requesters cannot set Approved or Rejected. Those outcomes should be controlled by the internal workflow.
- This package cannot guarantee the exact Kissflow process field mapping because the Inventory Management Process form schema was not included with the ZIP. Configure and test those mappings in Kissflow.
- The API returns success only when the webhook responds with an HTTP success status. Confirm the Kissflow integration run is successful and that a process item was created.
- Protect the public endpoint with suitable authentication/rate limiting before production use. Do not put the webhook URL in script.js or any public frontend file.
- Browser localStorage is only a local display cache; it is not the authoritative request database and does not sync manager decisions from Kissflow.
