## MODIFIED Requirements

### Requirement: Remember the device
A signed-in device SHALL stay signed in, with no new code, until the person signs
out on it or on every device, or until it goes more than 400 days without being
used, or until its account is deleted for not being used (see the data-retention spec). Each visit SHALL restart those 400 days. Signing in on one device SHALL NOT
sign out any other. Pages for signed-in people SHALL send a device that isn't
signed in to the sign-in page, and the sign-in page SHALL send a signed-in device
to My games.

#### Scenario: Reopen the app
- **WHEN** a signed-in person closes the browser and opens the app again
- **THEN** they see My games without being asked for a code

#### Scenario: Back after months
- **WHEN** a signed-in device is used again 300 days after its last visit
- **THEN** it is still signed in, and its 400 days start again from that visit

#### Scenario: Unused for over 400 days
- **WHEN** a device signed in, went unused for 401 days, and then opens My games
- **THEN** it is signed out and is taken to the sign-in page

#### Scenario: Two devices
- **WHEN** a person signs in on a second device
- **THEN** the first device is still signed in

#### Scenario: Signed-out device opens My games
- **WHEN** a device that is not signed in opens My games or My account
- **THEN** it is taken to the sign-in page

#### Scenario: Signed-in device opens sign-in
- **WHEN** a signed-in device opens the sign-in page
- **THEN** it is taken to My games
