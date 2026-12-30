const { createSendToken } = require("../utils/handleSendToken");

describe("createSendToken", () => {
  it("sets an HttpOnly cookie and never returns the JWT", () => {
    const originalSecret = process.env.JWT_SECRET;
    const originalExpiry = process.env.JWT_EXPIRES_IN;
    process.env.JWT_SECRET = "test-secret-long-enough-for-validation";
    process.env.JWT_EXPIRES_IN = "1d";
    process.env.NODE_ENV = "production";

    const cookieCalls = [];
    let jsonBody;
    const response = {
      cookie: (name, value, options) => cookieCalls.push({ name, value, options }),
      status: () => response,
      json: (body) => {
        jsonBody = body;
        return body;
      },
    };

    createSendToken({ _id: "507f1f77bcf86cd799439011" }, 200, response);

    expect(cookieCalls).toHaveLength(1);
    expect(cookieCalls[0].name).toBe("jwt");
    expect(cookieCalls[0].options.httpOnly).toBe(true);
    expect(cookieCalls[0].options.secure).toBe(true);
    expect(cookieCalls[0].options.sameSite).toBe("none");
    expect(JSON.stringify(jsonBody)).not.toContain(cookieCalls[0].value);

    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    if (originalExpiry === undefined) delete process.env.JWT_EXPIRES_IN;
    else process.env.JWT_EXPIRES_IN = originalExpiry;
  });
});
