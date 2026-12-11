# Fatherhood Authoring: Resource and Referral Framework

- **Status:** product/content design
- **Initial jurisdiction:** Germany
- **Launch language:** English, with source-language labels where a service is German-only
- **Expansion:** country packs for Europe and the United States
- **Boundary:** the navigator presents reviewed information and links; it does not make referrals, provide legal or clinical advice, or replace emergency services.

## Purpose

The resource navigator exists because some parenting, separation, financial, health, safety, and support needs cannot be solved responsibly by a self-guided course. It should help a father find an appropriate next place to look without pretending that a generic product understands his legal case, clinical needs, or local service availability.

It should be especially useful for fathers who are solo, separated, sharing care, newly arrived in a country, or under practical strain—while remaining relevant to any father.

## Coverage boundary

Germany is the only covered jurisdiction at first launch. A user outside Germany must not receive a supposedly country-aware local recommendation, phone number, or professional route until a reviewed country pack is published. Instead, show a clear generic message that the navigator does not yet cover their location and, for immediate danger, advise contacting local emergency services or a trusted local professional.

The Europe and US sources in this document are research anchors for later packs, not launch content. A resource record becomes user-visible only after its jurisdiction, contact path, language, review date, and safety applicability are approved.

## Taxonomy

Every resource must have one primary category and may have secondary categories.

### Immediate safety and emergency

For imminent danger to a child or adult, medical emergency, imminent violence, or an inability to stay safe. This is a high-visibility route, not a searchable content category.

### Violence, abuse, coercion, and safeguarding

For people experiencing or worried about domestic, sexual, psychological, economic, digital, or child-directed violence; stalking; coercive control; or risk of harm. Include resources for male victims, people worried about their own behaviour, and child/family safeguarding where verified.

### Child and family counselling

For parent-child strain, family transitions, parenting questions, grief, family communication, or help locating an appropriate professional.

### Mental health, substance use, and caregiver strain

For emotional distress, burnout, substance-use concerns, therapy/counselling discovery, and crisis support. Do not describe these services as diagnosis or treatment inside the product.

### Separation, co-parenting, and mediation

For safe, non-emergency support with parenting after separation, mediation, family counselling, and child-focused coordination. This category must be hidden behind a safety acknowledgement when appropriate.

### Legal, financial, employment, and benefits information

For official information about custody, child support, benefits, work, housing, and financial support. Link to first-party government/legal-aid discovery sources; do not summarise case-specific law or select a legal strategy.

### Childcare, school, and developmental support

For official/local routes concerning childcare, school, disability, health, or developmental concerns. Include a clear note that professional assessment is outside the product.

### Father peer support and community

For facilitated father groups, recognised father centres, mentoring, and community groups. Do not add unmoderated social-media groups as a product-endorsed support route.

### Migration, language, disability, and access

For multilingual, migrant, disability, rural-access, or interpreter-support routes. This category may cross-link to every other category.

## Required resource record

Each published record must contain:

```text
id
name
description
primaryCategory
secondaryCategories
country
regionOrCity
languages
audienceTags
contactMethods
officialOrProviderUrl
sourceType
isEmergency
isCrisis
accessNotes
costNotes
lastVerifiedAt
nextReviewAt
verifiedBy
reviewStatus
contentVersion
```

`sourceType` must distinguish an official authority, a regulated/public provider, a vetted charity/nonprofit, and a local community organisation. `reviewStatus` must be `draft`, `approved`, `stale`, or `retired`; only `approved` records may appear in user search results.

Do not store a user’s reason for opening a crisis/safety route, search history, contact details, case details, or location unless the user knowingly saves a non-sensitive preference. Resource use must not be used to target advertisements or infer a parenting/mental-health profile.

## Germany-first pack

The first launch pack should begin with a small, high-confidence set of first-party or clearly identified providers. It must not claim to be a comprehensive German directory.

### Official family, separation, and support discovery

[The Federal Family Portal’s guidance for single and separated parents](https://familienportal.de/familienportal/lebenslagen/trennung/allein-und-getrennterziehende-eltern/welche-unterstuetzung-gibt-es-fuer-getrennt-erziehende-und-alleinerziehende-eltern--126044) is the primary national anchor. It describes support through youth welfare offices and family counselling services, as well as financial/support categories. Use it as an official starting point and link users to local discovery—not as a replacement for individual legal advice.

### Violence and unsafe situations

[Hilfetelefon Gewalt an Männern](https://www.maennerhilfetelefon.de/) is a Germany-wide counselling route for men affected by violence and offers phone, chat, and email paths. Its own page must be the source of truth for availability, languages, and contact details. The product may show a directly verified contact method only after a current editorial check; otherwise it should link to the official page.

### Local father support

Local father centres can be useful but must be treated as geographically limited entries. Examples for the editorial pilot are [Väterzentrum Berlin](https://vaeterzentrum-berlin.de/) and [Väterzentrum Dresden / Papaseiten](https://www.papaseiten.de/). Before publication, tag each with city, language, scope, cost/access notes, and a review date. Never imply that a local organisation serves all of Germany.

### German content rules

- Label German-language resources honestly; do not imply English availability without confirmation.
- Link to official/local pages instead of paraphrasing changing benefits, support, custody, or school rules.
- Use “contact your local Jugendamt or family counselling service” as a discovery direction, never as a command to disclose a situation.
- Keep legal and financial links separate from co-parenting exercises so the product does not look like legal advice.

## Europe and US expansion model

### Europe

Create country packs, not a generic “Europe” legal/support directory. [112](https://digital-strategy.ec.europa.eu/en/policies/112) is an official emergency number available free of charge across the EU, but it is not a replacement for country-pack review. It may be shown only after the product confirms an EU location and approves that emergency copy; the initial Germany-only launch must not imply Europe-wide resource coverage.

Each country pack needs:

- a government/family-services discovery source;
- emergency and crisis sources reviewed for that country;
- a child/family counselling route;
- an abuse/safeguarding route that includes relevant audiences;
- an official legal/benefits information source;
- a local or national father-support source if one can be verified; and
- language/access information.

Do not publish a country pack until all essential categories are complete and locally reviewed.

### United States

Create a US pack with national anchors plus state/local discovery requirements. [988](https://988lifeline.org/) is an official national route for mental-health, suicide, and substance-use crisis support in the United States; its current official page must remain the source of truth. It must not appear in the Germany-only launch or for an unconfirmed location. Emergency and child/family services vary by state and locality, so the product should not present one federal directory as a complete solution.

The US pack requires state-aware resources for family services, legal-aid discovery, domestic-violence/safeguarding, child/family counselling, and father/community support before enabling local filtering.

## Crisis and safety routing rules

### Route 1: immediate danger

Show only concise, location-aware emergency guidance and a way to leave the product. In a covered jurisdiction, show the approved emergency route. In an uncovered jurisdiction, state only that local coverage is unavailable and advise contacting local emergency services now; do not guess a country-specific number or provider. Do not ask users to explain what is happening before showing this route.

### Route 2: violence, coercion, or unsafe contact

Offer a discreet route to specialised support. Do not show co-parenting scripts, shared-calendar ideas, or contact prompts. Do not retain an event log about the selection. Include a neutral leave/close option rather than trapping a user in a safety questionnaire.

### Route 3: emotional or mental-health crisis

Show country-specific crisis support and an emergency alternative. The US route can include 988 only after confirming the user is in the US; a Germany/Europe user must not see US-specific crisis guidance by default.

### Route 4: non-emergency practical need

Route to a category page with a short note that the navigator provides information, not legal/clinical advice. Offer filtering by country, language, household context, and locality only when records support it.

## Editorial workflow

1. **Source:** add a candidate from an official site, a recognised provider, or a locally vetted organisation.
2. **Verify:** confirm URL, jurisdiction, audience, category, contact path, language, cost/access notes, and whether it is emergency/crisis content.
3. **Review:** have a safeguarding reviewer approve safety relevance; have a local editor confirm legal/benefit/family-service wording.
4. **Publish:** record the source URL, reviewer, date, version, and next review date.
5. **Monitor:** run availability checks monthly and schedule human re-verification at least every 90 days for emergency/crisis/legal/benefits records and every 180 days for other records.
6. **Retire:** immediately hide a record when it is unavailable, materially changed, unverified at review, or reported as unsafe/inaccurate. Preserve an internal audit record but do not expose it to users.

User-reported corrections are valuable but must enter a moderated review queue; they must never alter public resources automatically.

## Display and accessibility standards

- Show source type, country/region, language, and last-reviewed date on every resource.
- Prefer a plain-language description of what a service offers over a list of generic keywords.
- Make outbound links explicit and open official pages in a predictable way.
- Provide a screen-reader label for emergency and safety routes; ensure keyboard access and high contrast.
- Offer a non-stigmatising no-match state that suggests official national/local discovery routes rather than implying the user has no help.
- Do not surface a resource based on stereotypes about gender, custody, income, race, migration, or mental health.

## Publication acceptance criteria

- Every record has a first-party/provider URL, jurisdiction, review date, and named editorial owner.
- Emergency, safety, legal, and crisis records pass a second reviewer.
- Germany’s initial pack contains at least one verified route for each essential category before launch.
- The unsafe-contact route can be found and exited without logging sensitive information.
- A German father and an English-speaking newcomer can identify the difference between general course material, official information, counselling, and emergency help in usability testing.

## Initial source register

- [Federal Family Portal: support for single and separated parents](https://familienportal.de/familienportal/lebenslagen/trennung/allein-und-getrennterziehende-eltern/welche-unterstuetzung-gibt-es-fuer-getrennt-erziehende-und-alleinerziehende-eltern--126044)
- [Hilfetelefon Gewalt an Männern](https://www.maennerhilfetelefon.de/)
- [Väterzentrum Berlin](https://vaeterzentrum-berlin.de/)
- [Väterzentrum Dresden / Papaseiten](https://www.papaseiten.de/)
- [European Commission: 112](https://digital-strategy.ec.europa.eu/en/policies/112)
- [United States: 988 Lifeline](https://988lifeline.org/)
