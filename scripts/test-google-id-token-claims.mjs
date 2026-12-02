// Unit tests for isValidGoogleIdTokenClaims (src/lib/cms/auth.ts) — pure logic, no
// network call and no real Google token required. Run with: npm run test:google-claims
import assert from "node:assert/strict";
import { isValidGoogleIdTokenClaims } from "../src/lib/cms/auth.ts";

const AUD = "325993927136-77ovcct1qf1j8l3mfqukg9guqq0tdnmn.apps.googleusercontent.com";
const DOMAIN = "thinklabdigitalsolutions.com";

const validClaims = {
  aud: AUD,
  email: "person@thinklabdigitalsolutions.com",
  email_verified: true,
  hd: DOMAIN,
  sub: "1234567890",
};

// 1. Happy path: everything correct.
assert.equal(isValidGoogleIdTokenClaims(validClaims, AUD, DOMAIN), true, "valid claims should pass");

// 2. email_verified as the string "true" (Google's tokeninfo returns it as a string).
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, email_verified: "true" }, AUD, DOMAIN),
  true,
  "string 'true' email_verified should pass"
);

// 3. Wrong audience (token issued to a different app) must fail.
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, aud: "some-other-app.apps.googleusercontent.com" }, AUD, DOMAIN),
  false,
  "wrong audience must fail"
);

// 4. Unverified email must fail.
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, email_verified: false }, AUD, DOMAIN),
  false,
  "unverified email must fail"
);
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, email_verified: "false" }, AUD, DOMAIN),
  false,
  "string 'false' email_verified must fail"
);
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, email_verified: undefined }, AUD, DOMAIN),
  false,
  "missing email_verified must fail"
);

// 5. Wrong/missing hosted domain (the actual thinklab.com bug) must fail.
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, hd: "thinklab.com" }, AUD, DOMAIN),
  false,
  "thinklab.com hosted domain must fail"
);
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, hd: undefined }, AUD, DOMAIN),
  false,
  "personal gmail.com account (no hd claim at all) must fail"
);
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, hd: "evil.com" }, AUD, DOMAIN),
  false,
  "arbitrary hosted domain must fail"
);

// 6. Email mismatched with everything else right but no email at all.
assert.equal(
  isValidGoogleIdTokenClaims({ ...validClaims, email: undefined }, AUD, DOMAIN),
  false,
  "missing email must fail"
);

// 7. Null/undefined claims (network call failed or tokeninfo rejected the token).
assert.equal(isValidGoogleIdTokenClaims(null, AUD, DOMAIN), false, "null claims must fail");
assert.equal(isValidGoogleIdTokenClaims(undefined, AUD, DOMAIN), false, "undefined claims must fail");

// 8. Access-token-shaped response: tokeninfo for an access token has no email/hd/email_verified at all.
assert.equal(
  isValidGoogleIdTokenClaims({ aud: AUD, scope: "openid email", expires_in: 3599 }, AUD, DOMAIN),
  false,
  "access-token-shaped response (no identity claims) must fail"
);

console.log("PASS: isValidGoogleIdTokenClaims — 13 cases");
