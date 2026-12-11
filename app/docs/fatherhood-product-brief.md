# Fatherhood Authoring: Product Brief

- **Status:** research-backed concept
- **Launch language:** English
- **Initial resource jurisdiction:** Germany
- **Expansion model:** Europe and the United States through reviewed, country-tagged resource packs
- **Product type:** self-guided education, reflection, practical planning, and support navigation

## Product promise

Fatherhood Authoring helps fathers build a safer, more connected, and more predictable family life through small, evidence-informed practices and a personal action plan.

It is for all fathers and father figures who choose to use it. It includes a dedicated pathway for solo, separated, shared-parenting, and non-resident fathers without treating those situations as deficits.

It is **not** a test of whether someone is a “good father.” It is not therapy, legal advice, custody mediation, a diagnostic tool, a parenting-fitness assessment, or an emergency service.

## Problem to solve

Fathers frequently find parenting information fragmented, abstract, directed at mothers by default, or disconnected from the practical strain of work, household responsibilities, separation, and limited support. Solo and separated fathers can additionally face isolation, high logistical load, co-parenting conflict, and uncertainty about where to obtain local help.

The product should turn broad intentions—“be more present,” “be calmer,” “be reliable”—into private, realistic practices, while helping users recognise when a problem needs qualified local support.

## Primary users

### Universal father path

Fathers of children aged 0–17 who want to improve day-to-day connection, routines, boundaries, and follow-through. They may live with the child full time, part time, or not at all.

### Dedicated single and separated-parent path

Fathers who are the primary or only day-to-day caregiver, share physical care after separation, live apart from their child, are rebuilding after divorce/bereavement, or need help navigating support systems. This path emphasises practical load, child-centred co-parenting where safe, and resource navigation.

### Inclusion requirements

The content must not assume a heterosexual couple, biological fatherhood, marriage, employment, citizenship, financial security, a child’s ability, or a safe relationship with another caregiver. The onboarding language must include fathers in blended, adoptive, LGBTQ+, migrant, disabled, and bereaved-family contexts.

## Jobs to be done

When a father is overwhelmed or unsure, he should be able to:

1. identify one family situation he can improve without being judged;
2. learn an age-appropriate practice for connection, routines, or boundaries;
3. try the practice for a week and reflect on what happened;
4. create a short personal plan that survives a busy or stressful week;
5. find a vetted local route for support when self-guided material is not enough; and
6. export a private record of his goals, practices, and next steps.

## Product principles

- **Child-centred, not father-scored.** Measure completion and self-chosen practice, never worthiness or parental fitness.
- **Strengths-based and concrete.** Start from what a user already does and offer one small next action.
- **Evidence-labelled.** Every developmental, health, or legal claim needs a source, scope, jurisdiction, and review date.
- **Safety first.** Avoid advice that could escalate abuse, coercion, stalking, child harm, self-harm, or acute distress.
- **Privacy by default.** Do not require a child’s name, school, date of birth, court record, address, or detailed abuse disclosure.
- **Accessible by design.** Plain English, short screens, captions/transcripts for media, keyboard use, high contrast, and no reading-level assumptions.
- **Local when it matters.** General parenting skills can be global; legal, benefits, health, school, and crisis routes must be country/locality specific.

## Core experience

### 1. Private orientation

The user sees a transparent statement of scope, privacy, and urgent-help boundary before any reflective exercise. He can browse the curriculum without recording sensitive context.

### 2. Optional pathway selection

Use non-diagnostic, skippable selections:

- children’s age band: 0–3, 4–7, 8–12, 13–17, or multiple;
- caregiving context: same household, shared care, lives apart, primary/solo parent, new/expecting father, or another situation;
- focus: connection, routines, boundaries, stress, separation/co-parenting, or finding support;
- country: Germany (covered at launch) or “my country is not covered yet”; and
- a persistent “I need urgent help” route that skips the course. It shows approved local options only for covered jurisdictions; elsewhere, it states that local coverage is unavailable and advises the user to contact local emergency services or a trusted local professional.

The product must explain that these selections personalise content locally; they are not stored until the user explicitly elects to save a plan. Onboarding and safety-gate choices must never use background autosave, and safety-route events must never be logged.

### 3. Six-part course and practice loop

Each section has:

- an evidence card with a clear claim and source;
- a short skill lesson;
- one child-age-aware example;
- a private reflection;
- a one-week practice;
- a check-in that normalises adjustment rather than success/failure; and
- an optional addition to the personal family plan.

The curriculum is specified in [the curriculum blueprint](fatherhood-curriculum.md).

### 4. Personal plan and export

At the end of each module, users can keep, change, or remove a practice. The capstone produces a 30-day plan organised around connection, routine, boundaries, support, and a next review date. It must be exportable without sending data to third parties.

### 5. Resource navigator

The user can filter reviewed support by country, region/city when available, household context, and need category. It provides a descriptive link and a clear label such as “official information,” “family counselling,” or “peer support”; it never represents a referral, legal opinion, or emergency response.

The taxonomy and governance model are specified in [the resource framework](fatherhood-resource-framework.md).

## Primary journey

```mermaid
flowchart LR
  entry[LandingOrDashboard] --> scope[ScopeAndSafety]
  scope --> urgent{UrgentSafetyNeed}
  urgent -->|Yes| referral[CountryAwareEmergencyAndSupport]
  urgent -->|No| context[OptionalContextSelection]
  context --> lesson[SkillLesson]
  lesson --> practice[OneWeekPractice]
  practice --> checkin[PrivateCheckIn]
  checkin --> plan[PersonalFamilyPlan]
  plan --> next[NextLessonOrResourceNavigator]
```

## MVP scope

Include:

- the six modules, practical exercises, private reflections, and 30-day plan;
- onboarding for child age, caregiving context, country, and focus;
- Germany-first official/support resource links with an editorial review date;
- a safety exit on every relevant route;
- export of the user’s own saved content; and
- content/version metadata needed to update or retire a lesson safely.

Exclude:

- legal advice, document drafting, custody strategy, mediation, or case management;
- clinical screening, diagnosis, treatment, or mental-health chat;
- social feed, unmoderated community, direct messaging, or peer matching;
- AI-generated personal parenting, legal, or crisis advice;
- payments, subscriptions, and advertising;
- claims that course completion improves a child’s health, safety, behaviour, or school performance; and
- resource coverage outside the reviewed jurisdictions.

## Safety and escalation requirements

- Put a clear scope statement and urgent-help route before sensitive flows and in the footer of co-parenting, stress, and discipline modules.
- Do not invite narrative disclosures of violence, abuse, stalking, criminal conduct, court cases, or a child’s identifiable information.
- If the user selects an unsafe situation, stop contextual tailoring and offer country-aware professional/emergency routes. Do not recommend contacting, negotiating with, or confronting another caregiver.
- For an uncovered country, show no unverified local service or phone number. Use only a clear generic safety instruction until a reviewed country pack exists.
- Have a qualified safeguarding reviewer approve wording, escalation conditions, resource labels, and content revisions before release.
- Treat every resource record as content that can expire: show review date, jurisdiction, owner, and source URL.

## Success measures

### Product-quality signals

- users can describe the product’s non-clinical/legal boundary after orientation;
- users can find the urgent-help and local-support route in a usability test;
- users finish an age/context-relevant practice without needing extra explanation;
- users report that the wording is respectful and does not shame solo or separated fathers; and
- reviewers can trace each factual claim to an approved source.

### Early product metrics

- orientation-to-first-practice activation rate;
- first-practice completion and seven-day check-in rate;
- percentage of users who create a 30-day plan;
- resource-navigator discoverability and outbound-link use; and
- qualitative usefulness, safety, and inclusion feedback.

Do not use child outcomes, parenting “scores,” legal outcomes, or mental-health symptom changes as product KPIs until a separately approved evaluation design exists.

## Content and governance roles

- **Product owner:** maintains scope, consent/privacy choices, and product decisions.
- **Content editor:** writes plain-English lessons and maintains citations.
- **Child-development reviewer:** approves developmental and parenting claims.
- **Safeguarding reviewer:** approves risk boundaries and emergency/referral pathways.
- **Local resource editor:** verifies jurisdiction, category, accessibility, and review date.
- **User research lead:** recruits diverse fathers and reports harms, confusion, and unmet needs.

## Validation gates

1. Five or more fathers across household contexts can complete a clickable/written prototype and find a relevant next step.
2. A child-development reviewer and safeguarding reviewer approve the first six modules.
3. Germany resource records are checked against first-party sources before publishing.
4. The product passes a privacy review that confirms it does not require high-risk family data.
5. A technical decision record selects an implementation boundary only after the course, resource, and data requirements are stable.

## Related documents

- [Research dossier](fatherhood-research.md)
- [Curriculum blueprint](fatherhood-curriculum.md)
- [Resource framework](fatherhood-resource-framework.md)
- [Technical integration decision](fatherhood-integration-decision.md)
