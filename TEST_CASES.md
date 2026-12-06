# FraudGuard Presentation Test Cases

These scenarios are for the local demo. They use simulated INR transactions and do not contact a bank or move real money.

## Test setup

- Start PostgreSQL, the backend, the frontend, and the ML service with the trained `model.joblib` loaded.
- Use seeded demo accounts from the README (the seeded customer account starts with ₹125,000 on a fresh database; newly registered customers start with ₹10,000).
- The high-risk transaction scenario needs at least ₹105,600 available and the four default fraud rules enabled.

## Functional test cases

| ID | Scenario and steps | Expected result |
|---|---|---|
| TC-01 | Sign in with a valid seeded customer account. | Customer dashboard opens and shows the account balance and transaction simulator. |
| TC-02 | Sign in with a valid email and incorrect password. | Login is rejected; no authenticated session is created. |
| TC-03 | As a customer, request a staff-only cases endpoint. As an auditor, try to submit a staff decision. | Customer request is forbidden; auditor remains read-only. |
| TC-04 | With sufficient balance and no recent high transaction velocity, simulate a ₹1,500 retail purchase with both risk checkboxes off. | Transaction is completed; balance decreases by ₹1,500; no fraud case is created for a low-risk result. |
| TC-05 | With ₹10,000 available, submit a transaction for ₹10,001. | Request is rejected for insufficient funds before scoring; no transaction or balance debit is recorded. |
| TC-06 | On a fresh seeded account, make six ₹100 normal transactions within one hour. Then submit ₹105,000, choose Crypto/Gaming, and enable both “New / Unrecognized Device” and “International Cross-Border.” | With the active trained model and default rules, the combined score is High: transaction is flagged, the amount is deducted, an alert and case are created, and the customer receives a security notification. |
| TC-07 | Raise a dispute against a transaction owned by the signed-in customer. | Dispute is saved as `submitted`, appears in the staff Customer Disputes inbox, and the customer receives a confirmation. |
| TC-08 | Try to dispute a transaction owned by another customer, then try submitting a second dispute for the same transaction. | First request is rejected as not found; duplicate request is rejected as a conflict; no extra dispute is created. |
| TC-09 | As an analyst, approve a submitted dispute for a charged transaction and enter a decision note. | Demo account is credited once, transaction becomes reversed, dispute is resolved, customer is notified, and the action is audited. |
| TC-10 | As an analyst, reject a submitted dispute with a decision note. | Dispute is rejected and the customer is notified; account balance is unchanged. |
| TC-11 | Try to approve or reject with a blank note, then retry a dispute that has already been resolved. | Blank note is rejected; repeat resolution returns a conflict and cannot issue another refund. |
| TC-12 | Approve a dispute for a transaction that was blocked or already reversed. | Dispute can be resolved, but no additional refund is issued. |
| TC-13 | As a manager, reassign an open case to another active analyst. | Case assignment changes and is reflected in the manager/analyst case views. |
| TC-14 | As an auditor, review cases and audit events. | Records can be viewed, but decision and reassignment actions are denied. |

## Edges covered by automated tests

The backend Jest suite covers risk bands (including the Critical score boundary), required dispute notes, successful refund and reversal, blocked-transaction approval without a refund, and prevention of duplicate refunds. The ML pytest suite covers prediction validation and model/feature behavior.

## Demo limitations to explain

- The high-risk transaction in TC-06 requires a fresh seeded balance; a new account with ₹10,000 cannot afford the ₹105,000 example.
- With the trained model loaded, the current default rules and anomaly score do not reliably produce a live Critical/blocked case. The Critical boundary is covered by the risk-calculation unit test, not promised as a live-model demo.
- Fraud decisions and dispute outcomes are simulated. No real card, account, merchant, or bank action occurs.
