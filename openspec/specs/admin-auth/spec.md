## ADDED Requirements

### Requirement: Closed login without public registration
The system SHALL provide an authentication endpoint and header login panel exclusively for pre-provisioned users, with no public sign-up functionality.

#### Scenario: Initial admin user logs in successfully
- **WHEN** `leonardo.lobo@unet.edu.ve` submits valid credentials in the top login panel
- **THEN** the system SHALL authenticate the user, issue a session token, and display the authenticated administrative workspace

#### Scenario: Invalid credentials rejected
- **WHEN** a user submits an unknown email or wrong password
- **THEN** the system SHALL return HTTP 401 and display an authentication error without granting access

### Requirement: Admin-provisioned users with auto-generated password
The system SHALL allow an authenticated user to create new authorized users by providing only full name and email, automatically generating a secure random password shown once.

#### Scenario: Creating a new authorized user
- **WHEN** an authenticated user submits a valid name and unique email in the "Agregar Usuario" panel
- **THEN** the system SHALL generate a random password, store only its cryptographic hash, and return the generated password once with a copy-to-clipboard action

#### Scenario: Duplicate email rejected
- **WHEN** an authenticated user attempts to create a user with an already registered email
- **THEN** the system SHALL reject the request with HTTP 409 and an informative message
