# Security Specification for Community Hero

## 1. Data Invariants
- **User Profile**: Must have a valid UID, email, displayName, and point balance. Point balance must be an integer.
- **Leaderboard Entry**: Must correspond to a valid user profile and match the point count.
- **Civic Issue**:
  - Title and description must not exceed length limits to avoid Denial of Wallet/exhaustion.
  - Latitude and longitude must be valid coordinates.
  - Status must be one of: `Pending`, `Verified`, `In Progress`, `Resolved`.
  - Severity must be one of: `Low`, `Medium`, `High`, `Critical`.
- **Comment**: Must be associated with an existing civic issue and written by a logged-in user or recognized guest.

## 2. The "Dirty Dozen" Malicious Payloads
These payloads attempt to exploit security vulnerabilities such as privilege escalation, state bypass, or resource poisoning:

1. **User Spoofing**: Attempting to create a user profile with another user's UID.
2. **Infinite Points Injection**: Setting user point balance to `9999999` upon creation.
3. **Leaderboard Tampering**: Updating another user's leaderboard points directly.
4. **Issue Title Poisoning**: Creating an issue with a 50MB title string to cause storage exhaustion.
5. **Illegal State Transition**: Creating an issue with status already set to `Resolved` without municipal verification.
6. **Fake GPS Coordinates**: Creating an issue with string lat/lng instead of floating numbers.
7. **Comment Identity Theft**: Posting a comment with `userId` of another registered user.
8. **Negative Points Award**: Setting another user's profile points to negative.
9. **Fake Verification Influx**: Spamming `verificationCount` increment by large numbers instead of single units.
10. **Bypassing Department Routing**: Assigning an issue to a non-existent municipal department or using special characters.
11. **Malicious Verification Log**: Injecting extra fields (e.g., admin flags) into a verification event.
12. **Guest Impersonation**: Modifying another user's details by claiming to be a `guest_` user.

## 3. The Test Spec (Reference Blueprint)
Our rules are fully defensive against all such malicious payloads. Each rule checks types, sizes, values, and authenticity.
