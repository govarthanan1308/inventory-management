
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });
  }

  try {
    const accountId = process.env.KISSFLOW_ACCOUNT_ID;
    const accessKeyId = process.env.KISSFLOW_ACCESS_KEY_ID;
    const accessKeySecret = process.env.KISSFLOW_ACCESS_KEY_SECRET;

    if (!accountId || !accessKeyId || !accessKeySecret) {
      return res.status(500).json({
        success: false,
        message: "Kissflow API credentials are missing"
      });
    }

    const url = new URL(
      `https://refexgroup.kissflow.com/user/2/${encodeURIComponent(accountId)}/`
    );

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
      console.error("Kissflow API status:", response.status);
      return res.status(502).json({
        success: false,
        message: "Unable to retrieve employees from Kissflow"
      });
    }

    const users = await response.json();

    if (!Array.isArray(users)) {
      throw new Error("Unexpected employee response");
    }

    const employees = users
      .filter(user => user._id && user.Email)
      .map(user => ({
        id: user._id,
        name: user.Name || user.FirstName || "",
        email: user.Email,
        department: user.Department || ""
      }));

    return res.status(200).json({
      success: true,
      count: employees.length,
      employees
    });

  } catch (error) {
    console.error("Employee API error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Employee data could not be retrieved"
    });
  }
}
