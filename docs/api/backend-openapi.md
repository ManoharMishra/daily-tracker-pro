## Backend API Contract - Daily Tracker Pro

### Response Envelope

All endpoints return:

```json
{
  "success": true,
  "data": {},
  "message": "human readable message",
  "error": null
}
```

On error:

```json
{
  "success": false,
  "data": null,
  "message": "short description",
  "error": "detailed error or code"
}
```

Authentication: JWT via `Authorization: Bearer <token>`.  
Roles: `EMPLOYEE`, `MANAGER`, `ADMIN`.

---

### 1. Auth APIs

#### 1.1 Register

- **Method**: `POST`
- **Path**: `/auth/register`
- **Auth**: No
- **Roles**: N/A
- **Request Body**:

```json
{
  "email": "user@example.com",
  "name": "Optional Name",
  "password": "min 8 chars"
}
```

- **Response** (`data`):

```json
{
  "accessToken": "jwt-token",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "Optional Name",
    "role": "EMPLOYEE"
  }
}
```

#### 1.2 Login

- **Method**: `POST`
- **Path**: `/auth/login`
- **Auth**: No
- **Roles**: N/A
- **Request Body**:

```json
{
  "email": "user@example.com",
  "password": "password"
}
```

- **Response** (`data`): same as Register.

---

### 2. User APIs

#### 2.1 Get current user

- **Method**: `GET`
- **Path**: `/users/me`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Response** (`data`):

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "Optional Name",
  "createdAt": "iso-date",
  "updatedAt": "iso-date",
  "role": "EMPLOYEE"
}
```

#### 2.2 Get user by ID

- **Method**: `GET`
- **Path**: `/users/:id`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Response**: same as `/users/me`.

#### 2.3 Update user

- **Method**: `PATCH`
- **Path**: `/users/:id`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Request Body**:

```json
{
  "name": "New Name"
}
```

- **Response**: updated user.

---

### 3. Daily Tracker APIs

#### 3.1 Create submission (text/manual)

- **Method**: `POST`
- **Path**: `/daily-tracker/submissions`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Request Body**:

```json
{
  "text": "What I did today...",
  "voiceTranscription": "optional",
  "attachments": {},
  "date": "2026-03-17"
}
```

- **Response** (`data`):

```json
{
  "id": "submission-uuid",
  "status": "PENDING_AI"
}
```

---

### 4. Voice Submission APIs

#### 4.1 Upload voice note

- **Method**: `POST`
- **Path**: `/voice/upload`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Content-Type**: `multipart/form-data`
- **Form fields**:
  - `file`: audio file (required)
  - `date`: optional ISO date

- **Response** (`data`):

```json
{
  "status": "queued"
}
```

---

### 5. AI Analysis APIs

#### 5.1 Get AI report by submission

- **Method**: `GET`
- **Path**: `/ai-reports/:submissionId`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Response** (`data`):

```json
{
  "id": "ai-report-uuid",
  "submissionId": "submission-uuid",
  "summary": "AI summary of work",
  "productivity": "LOW",
  "tasksCompleted": ["task 1"],
  "blockers": ["blocker 1"],
  "rawJson": {},
  "createdAt": "iso-date",
  "updatedAt": "iso-date"
}
```

---

### 6. Manager Review APIs

#### 6.1 List submissions for review

- **Method**: `GET`
- **Path**: `/manager/submissions`
- **Auth**: Required
- **Roles**: `MANAGER`, `ADMIN`
- **Response** (`data`):

```json
[
  {
    "id": "submission-uuid",
    "userId": "employee-uuid",
    "text": "Work text...",
    "voiceTranscription": "optional",
    "attachments": {},
    "date": "iso-date",
    "status": "PENDING_AI",
    "createdAt": "iso-date",
    "updatedAt": "iso-date"
  }
]
```

#### 6.2 Get submission + reviews

- **Method**: `GET`
- **Path**: `/manager/submissions/:id`
- **Auth**: Required
- **Roles**: `MANAGER`, `ADMIN`
- **Response** (`data`):

```json
{
  "submission": {
    "id": "submission-uuid",
    "userId": "employee-uuid",
    "text": "Work text...",
    "voiceTranscription": "optional",
    "attachments": {},
    "date": "iso-date",
    "status": "PENDING_AI",
    "createdAt": "iso-date",
    "updatedAt": "iso-date",
    "user": {
      "id": "employee-uuid",
      "email": "emp@example.com",
      "name": "Employee Name"
    }
  },
  "reviews": [
    {
      "id": "review-uuid",
      "submissionId": "submission-uuid",
      "managerId": "manager-uuid",
      "status": "PENDING",
      "comment": "string or null",
      "createdAt": "iso-date",
      "updatedAt": "iso-date"
    }
  ]
}
```

#### 6.3 Approve submission

- **Method**: `POST`
- **Path**: `/manager/submissions/:id/approve`
- **Auth**: Required
- **Roles**: `MANAGER`, `ADMIN`
- **Request Body**:

```json
{
  "comment": "optional comment"
}
```

- **Response** (`data`): review with `status: "APPROVED"`.

#### 6.4 Reject submission

- **Method**: `POST`
- **Path**: `/manager/submissions/:id/reject`
- **Auth**: Required
- **Roles**: `MANAGER`, `ADMIN`
- **Request Body**:

```json
{
  "comment": "reason"
}
```

- **Response** (`data`): review with `status: "REJECTED"`.

#### 6.5 Comment on submission

- **Method**: `POST`
- **Path**: `/manager/submissions/:id/comment`
- **Auth**: Required
- **Roles**: `MANAGER`, `ADMIN`
- **Request Body**:

```json
{
  "comment": "manager comment"
}
```

- **Response** (`data`): review with `status: "PENDING"`.

---

### 7. Chat APIs

#### 7.1 Chat with AI assistant

- **Method**: `POST`
- **Path**: `/chat`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Request Body**:

```json
{
  "message": "What did I do last week?",
  "contextType": "self"
}
```

- **Response** (`data`):

```json
{
  "reply": "AI-generated answer based on submissions context"
}
```

---

### 8. Analytics APIs

#### 8.1 Team analytics

- **Method**: `GET`
- **Path**: `/analytics/team`
- **Auth**: Required
- **Roles**: `MANAGER`, `ADMIN`
- **Query**:
  - `from`: optional ISO date
  - `to`: optional ISO date

- **Response** (`data`):

```json
{
  "submissionCount": 42,
  "productivityScore": 2.4,
  "blockersCount": 5,
  "approvalRate": 0.8
}
```

---

### 9. Notification APIs (proposed)

#### 9.1 List notifications

- **Method**: `GET`
- **Path**: `/notifications`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Response** (`data`):

```json
[
  {
    "id": "notification-uuid",
    "type": "SUBMISSION_CREATED",
    "title": "Report submitted",
    "body": "Your daily report has been submitted.",
    "readAt": null,
    "createdAt": "iso-date",
    "emailSent": false,
    "metadata": {
      "submissionId": "submission-uuid"
    }
  }
]
```

#### 9.2 Mark notification as read

- **Method**: `POST`
- **Path**: `/notifications/:id/read`
- **Auth**: Required
- **Roles**: `EMPLOYEE`, `MANAGER`, `ADMIN`
- **Response** (`data`): updated notification object.

---

### 10. Health API

#### 10.1 Health check

- **Method**: `GET`
- **Path**: `/health`
- **Auth**: No
- **Roles**: N/A
- **Response** (`data`): Nest Terminus health result (database status, etc.).

