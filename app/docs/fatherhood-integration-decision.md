# Fatherhood Authoring: Technical Integration Decision

- **Decision status:** recommended architecture for implementation after validation
- **Decision:** build Fatherhood Authoring as a dedicated product surface inside the existing monorepo, not as a generic fourth `AuthoringModule` and not as a separate app in the first release.
- **Immediate action:** no product code is added in this research phase.

## Context

The current application is a pnpm monorepo with:

- a React PWA in `apps/web`;
- a Fastify API and Prisma/PostgreSQL database in `apps/api`;
- shared TypeScript programme data in `packages/shared`; and
- three reflective programmes—Present, Past, and Future—stored as a private JSON `AuthoringDocument` per user/module.

The existing model is well suited to private free-form authoring:

- [`packages/shared/src/index.ts`](../packages/shared/src/index.ts) defines the module/data unions.
- [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) persists an enum-backed `AuthoringModule` and JSON documents.
- [`apps/api/src/routes/authoring.ts`](../apps/api/src/routes/authoring.ts) validates and saves those documents.
- [`apps/web/src/App.tsx`](../apps/web/src/App.tsx), [`DashboardPage.tsx`](../apps/web/src/pages/DashboardPage.tsx), and [`Layout.tsx`](../apps/web/src/components/Layout.tsx) expose the programme routes/navigation.
- [`apps/web/src/lib/export.ts`](../apps/web/src/lib/export.ts) exports the current three-programme authoring data.

Fatherhood Authoring adds requirements the current authoring-document pattern does not model: versioned lessons, sources/citations, review status, age and household paths, safety gates, Germany-first resources, resource-review dates, and private action-plan/progress data.

## Options considered

### Option A: fourth authoring module

Add `fatherhood` to the existing Prisma `AuthoringModule` enum and build one more JSON document/page following Past or Future Authoring.

**Advantages**

- quickest route to a reflection-only prototype;
- reuses authentication, autosave, progress, dashboard cards, export, and Docker deployment;
- follows an existing user experience.

**Limits**

- a single JSON blob makes lesson versioning, citation approval, resource expiry, and localisation difficult to govern;
- the generic authoring API would accumulate product-specific safety and curriculum rules;
- resources would be static application content or unreviewed data rather than editorially managed records;
- the combined course/resource journey is not simply another long-form writing exercise; and
- a safety exit should work outside the normal authenticated programme flow.

**Conclusion:** acceptable only for a disposable content prototype. It is not the recommended production boundary.

### Option B: dedicated Fatherhood Authoring surface in the monorepo

Add a bounded feature area with dedicated API routes, data models, shared content definitions, and web routes while reusing the app’s authentication, deployment, design system, and account/export infrastructure.

**Advantages**

- matches the course, action-plan, resource, citation, and review requirements;
- keeps the existing authoring product stable;
- permits resource review dates and country expansion without schema abuse;
- supports a public safety/resource route alongside private saved plans; and
- preserves a single deployment and account system during validation.
- can enforce explicit-save privacy rules instead of inheriting generic autosave behaviour.

**Costs**

- requires new Prisma models/migrations, route validation, UI states, tests, and a content-review workflow;
- needs explicit privacy/safety design rather than copying the current free-text model.

**Conclusion:** recommended.

### Option C: separate standalone app

Create a separately branded PWA and either share packages or duplicate account/deployment infrastructure.

**Advantages**

- maximum product and branding independence;
- strongest separation if a future business model, audience, or safety review requires it.

**Costs**

- duplicates or complicates auth, account deletion, export, deployment, and PWA maintenance;
- offers no benefit before the product/curriculum is validated; and
- is premature because the current project has no payments, entitlement, or multi-product platform layer.

**Conclusion:** defer. Revisit only if validation shows a different product identity, distribution model, or risk boundary.

## Chosen architecture

```mermaid
flowchart LR
  public[PublicSafetyAndResources] --> resourceApi[ResourceAPI]
  app[AuthenticatedAppShell] --> fatherhoodUi[FatherhoodRoutes]
  fatherhoodUi --> curriculumApi[CurriculumAndPlanAPI]
  curriculumApi --> fatherhoodData[FatherhoodDataModels]
  resourceApi --> resourceData[ReviewedResourceRecords]
  shared[VersionedSharedContent] --> curriculumApi
  shared --> fatherhoodUi
```

### Web routes

- `/app/fatherhood` — private programme home and selected path.
- `/app/fatherhood/learn/:moduleId` — lesson and practice flow.
- `/app/fatherhood/plan` — saved 30-day plan and export.
- `/app/fatherhood/support` — filtered resource navigator for signed-in users.
- `/support` — public, low-data safety/resource entry; it must not require authentication or a disclosure.

The existing dashboard can later display Fatherhood Authoring as an optional product card. It should not be counted in the current “life narrative” unless a later product decision explicitly defines an appropriate narrative/export relationship.

### API boundaries

Use a new `fatherhood` route group rather than adding product-specific branches to `authoring.ts`.

- `GET /fatherhood/overview` — low-risk programme metadata and the user’s saved high-level progress.
- `GET /fatherhood/lessons/:lessonId` — approved lesson content appropriate to the selected locale/path.
- `PUT /fatherhood/progress/:lessonId` — explicitly saved, validated user completion/practice state.
- `GET` and `PUT /fatherhood/plan` — explicitly saved private action-plan state.
- `GET /resources` — approved resource records filtered by country/category/language; no sensitive user context required.
- `GET /support` or a static public support endpoint — urgent/non-urgent category discovery without session data.

All write routes require authentication and strict Zod validation. Resource reads must return only approved, non-stale records.

### Data boundary

Separate user work from reviewed public content.

**Version-controlled lesson catalogue**

Keep the initial six modules, lesson IDs, evidence/source IDs, copy, age/context tags, and content version in `packages/shared`. This fits the project’s current content-in-repository convention and keeps code/content reviewable.

**Dedicated user data**

Add a dedicated fatherhood data model for:

- programme enrolment/content version;
- selected non-sensitive pathway preferences;
- per-lesson completion and optional practice/reflection;
- private 30-day plan; and
- export metadata.

Persist this data only after a deliberate user save/continue action. Never reuse the existing debounced `useAutosave` pattern for onboarding, safety gates, or sensitive free text; safety-route events must not be stored or logged.

Do not attach this product to `UserProfile`: that model is tied to legacy OCEAN/profile behaviour and is not reliably created by the current application.

**Reviewed resource data**

Use a dedicated resource model or content-admin source with at least the required fields in [the resource framework](fatherhood-resource-framework.md): jurisdiction, audience, source, review status, review date, and expiry/review deadline. A resource directory cannot be safely represented as a static unversioned list in a lesson document.

### Content review boundary

Every lesson and resource must have a source/review status before it can be delivered. Content updates must preserve a `contentVersion` in saved user progress so a user can finish or export the plan they began rather than silently receiving a materially different course.

## Implementation map

When implementation is authorised, change only the following areas as needed:

1. **Shared product definitions**
   - Add `packages/shared/src/fatherhood.ts` for typed lesson catalogue, source IDs, path tags, default plan/progress shapes, and normalisers.
   - Re-export its public types from [`packages/shared/src/index.ts`](../packages/shared/src/index.ts).

2. **Database and API**
   - Add dedicated Prisma models/migrations in [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).
   - Add `apps/api/src/routes/fatherhood.ts` and `apps/api/src/routes/resources.ts`.
   - Register both in [`apps/api/src/index.ts`](../apps/api/src/index.ts).
   - Do not expand [`apps/api/src/routes/authoring.ts`](../apps/api/src/routes/authoring.ts) beyond shared account/export interoperability.

3. **Web experience**
   - Add Fatherhood page/routes in [`apps/web/src/App.tsx`](../apps/web/src/App.tsx).
   - Add a dashboard card only after the programme home is usable in [`apps/web/src/pages/DashboardPage.tsx`](../apps/web/src/pages/DashboardPage.tsx).
   - Add navigation in [`apps/web/src/components/Layout.tsx`](../apps/web/src/components/Layout.tsx) after confirming it does not overcrowd the mobile tab bar.
   - Reuse existing primitives such as `PageHeader`, `Card`, `Button`, and `SaveStatusBadge` where appropriate, but create product-specific components for safety gates, citation cards, lesson practice, and resources. Do not reuse `useAutosave` for onboarding, safety, or sensitive reflection flows.

4. **Privacy and export**
   - Extend [`apps/web/src/lib/export.ts`](../apps/web/src/lib/export.ts) only for a user’s private Fatherhood plan/progress—not public resource records or safety-route events.
   - Make account deletion include the new models.
   - Do not add analytics to sensitive resource/safety paths in the first release.

5. **Quality**
   - Add unit tests for normalisation, Zod validation, safety routing, resource visibility, and export.
   - Add route/component tests for unauthenticated public support, authenticated private plan storage, and stale-resource suppression.
   - Add a CI test/lint/build workflow before calling the product production-ready; the repository currently has build scripts but no automated test or CI setup.

## Delivery sequence

### Phase 0: content validation

Complete the research, product brief, curriculum, resource framework, and user/expert review defined in the adjacent documents. No code or public resources yet.

### Phase 1: low-fidelity prototype

Create a clickable or written prototype of the onboarding, one lesson, unsafe-contact exit, personal plan, and Germany resource navigation. Test it with target fathers and reviewers. Use findings to revise language, navigation, and content scope.

### Phase 2: product foundation

Implement the dedicated models, routes, shared catalogue, authenticated programme home, public support entry, and privacy/export/delete integration behind a feature flag. Verify migrations and data isolation.

### Phase 3: course and plan

Implement the six modules, age/context presentation, practice/check-in state, private plan, and export. Do not add AI summaries or parenting advice generation.

### Phase 4: Germany resources

Implement approved-resource retrieval and editorial metadata. Publish only the verified Germany-first pack. Monitor stale/expired records.

### Phase 5: readiness review

Run accessibility, privacy, security, safeguarding, content, and usability checks. Decide whether to expose the product card in the dashboard and begin country-pack expansion.

## Non-goals for the first implementation

- user-facing AI advice or chat;
- payment, subscription, advertisement, or data monetisation;
- community/forum/direct-message features;
- legal-document generation, mediation, case management, or custody guidance;
- diagnostic/clinical tools or mandatory disclosure;
- a “good father” score, child-outcome score, or fitness assessment; and
- a standalone deployment.

## Decision gates before code

Code should not begin until all of the following are true:

- the initial six modules are approved by child-development and safeguarding reviewers;
- the Germany resource pack has named editorial ownership and a re-verification process;
- usability testing confirms that users find the safety exit before co-parenting guidance;
- data/privacy review confirms that sensitive family details are optional and minimised;
- the content team accepts the versioning and citation workflow; and
- the selected implementation phase has explicit acceptance tests.

## Rationale

This choice is deliberately more structured than adding a fourth reflective worksheet because the researched product is a course plus a support navigator, not merely an authoring exercise. It preserves the project’s existing self-hosted, private foundation while avoiding premature platform separation and keeping high-risk content under dedicated validation and review controls.
