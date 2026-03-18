Project: Daily Tracker Pro

Architecture:
- Multi-tenant SaaS
- NestJS backend
- NextJS frontend
- Prisma ORM
- Redis queue
- AI worker service

Rules:

1. Every feature must be a NestJS module
2. Modules must include controller, service, DTO
3. All tenant data must include organization_id
4. AI processing runs in ai-worker
5. Chat system uses WebSockets