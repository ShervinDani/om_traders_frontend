# OM Traders V1 Frontend

Create React App frontend.

## Run

```bash
npm install
npm start
```

Default API:

`http://localhost:8080/api/v1`

Override with:

`REACT_APP_API_BASE_URL`

## V1 authentication

There is no JWT. The login endpoint validates the admin email/password with the backend and returns user information. The frontend stores that user in:

`localStorage.om_admin_user`

This is intentionally temporary for V1.

## Admin routes

- `/admin/login`
- `/admin/dashboard`
- `/admin/requests`
- `/admin/requests/:requestNumber`
- `/admin/services`
- `/admin/technicians`
- `/admin/quotations`
- `/admin/quotations/:quotationNumber`
- `/admin/invoices`
- `/admin/invoices/:invoiceNumber`
- `/admin/projects`
- `/admin/reviews`

## Customer routes

- `/`
- `/services`
- `/projects`
- `/reviews`
- `/request-service`
- `/request-history`

Request history directly uses the email in V1 because OTP is intentionally deferred.
