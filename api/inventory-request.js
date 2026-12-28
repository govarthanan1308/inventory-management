
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      success: false,
      message: "Method not allowed."
    });
  }

  const item = req.body || {};

  const required = [
    "requestId",
    "requestDate",
    "requestedBy",
    "department",
    "productName",
    "requestedQuantity",
    "fulfillmentLocation",
    "requestPriority"
  ];

  const missing = required.filter(key =>
    item[key] === undefined ||
    item[key] === null ||
    String(item[key]).trim() === ""
  );

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Missing required fields: ${missing.join(", ")}`
    });
  }

  const accountId = process.env.KISSFLOW_ACCOUNT_ID;
  const accessKeyId = process.env.KISSFLOW_ACCESS_KEY_ID;
  const accessKeySecret = process.env.KISSFLOW_ACCESS_KEY_SECRET;
  const webhookUrl = process.env.KISSFLOW_WEBHOOK_URL;

  if (!accountId || !accessKeyId ||
      !accessKeySecret || !webhookUrl) {
    return res.status(500).json({
      success: false,
      message: "Kissflow configuration is missing."
    });
  }

  const baseUrl = "https://refexgroup.kissflow.com";

  async function findKissflowUser(email) {
    const normalizedEmail = String(email).trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error(`Invalid email address: ${normalizedEmail}`);
    }

    const url = new URL(
      `${baseUrl}/user/2/${encodeURIComponent(accountId)}/`
    );

    url.searchParams.set("q", normalizedEmail);
    url.searchParams.set("page_number", "1");
    url.searchParams.set("page_size", "100");
    url.searchParams.set("_user_type", "User");
    url.searchParams.set("invited_user", "false");

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Access-Key-Id": accessKeyId,
        "X-Access-Key-Secret": accessKeySecret
      }
    });

    if (!response.ok) {
      console.error("User lookup HTTP status:", response.status);
      throw new Error("Kissflow employee lookup failed.");
    }

    const users = await response.json();

    if (!Array.isArray(users)) {
      console.error("Unexpected user lookup response.");
      throw new Error("Unexpected Kissflow Users API response.");
    }

    const matchedUser = users.find(user =>
      String(user.Email || "").trim().toLowerCase() === normalizedEmail
    );

    if (!matchedUser || !matchedUser._id) {
      throw new Error(
        `No matching active Kissflow user found for ${normalizedEmail}.`
      );
    }

    return matchedUser._id;
  }

  try {
    // Resolve Requested By
    const requestedById = await findKissflowUser(item.requestedBy);

    // Resolve Inventory Manager when provided
    let inventoryManagerId = "";

    if (item.inventoryManager &&
        String(item.inventoryManager).trim()) {
      inventoryManagerId = await findKissflowUser(
        item.inventoryManager
      );
    }

    if (
      !Number.isInteger(Number(item.requestedQuantity)) ||
      Number(item.requestedQuantity) < 1
    ) {
      throw new Error(
        "Requested quantity must be a positive whole number."
      );
    }

    // Preserve all other request fields
    const kissflowPayload = {
      ...item,
      requestedBy: { _id: requestedById },
      inventoryManager: inventoryManagerId
        ? { _id: inventoryManagerId }
        : ""
    };

    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(kissflowPayload)
    });

    if (!upstream.ok) {
      const errorDetails = await upstream.text();

      console.error(
        "Kissflow webhook error:",
        upstream.status,
        errorDetails.slice(0, 1500)
      );

      return res.status(502).json({
        success: false,
        message: "Kissflow rejected the request. Check Integration Run History."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Inventory request submitted successfully."
    });

  } catch (error) {
    console.error("Inventory submission error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message ||
        "Inventory request submission failed."
    });
  }
}
