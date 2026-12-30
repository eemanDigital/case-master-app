# Matter lifecycle

## Separate operational status from court stage and result

`Matter.status` describes the firm's operational state: `active`, `pending`,
`on-hold`, `completed`, `closed`, or `archived`. `Matter.outcome` records the
legal result independently. Litigation `currentStage` records the procedural
stage. A completed result does not mean that enforcement is complete.

Status or outcome changes on litigation matters must be consistent with the
litigation detail. Bulk updates cannot change litigation lifecycle fields.
Matter updates that change status or outcome and litigation detail updates
validate the combined state before saving it.

## Litigation stage prerequisites

- `judgment` requires a judgment date and outcome.
- `appeal` requires an appeal date, appellate court, and appeal suit number.
  A concluded appeal also requires its decision date.
- `execution` requires a final judgment, an execution application date, and an
  enforcement method. Marking execution satisfied requires a satisfaction date.
- `settled` requires a settlement date and recorded terms.
- `closed` marks administrative closure; it does not replace the recorded
  judgment, appeal, or settlement result.

Recording a final judgment or settlement completes the matter. Filing a
pending appeal reopens it and clears the current matter outcome while retaining
the underlying judgment. Concluding an appeal completes the matter with the
appeal disposition. Execution remains active until marked satisfied; satisfaction
completes the matter. Stage changes and synchronized matter status/outcome
changes record the acting user, timestamp, source, and optional reason.

Stages include filing, service, pleadings, discovery, pre-trial, trial, ruling,
judgment, appeal, execution, settlement, and closure. Criminal-specific options
include arraignment, bail, plea, prosecution, defence, verdict, and sentencing.
Stages are not a universal linear sequence: procedure depends on the court,
case type, and applicable rules.

## Scope and procedural deadlines

The lifecycle captures case milestones and execution progress; it does not
calculate limitation periods, appeal time limits, service deadlines, or other
statutory periods. Those require explicit jurisdiction, court, case-type, and
rule-version data and should be implemented as sourced deadlines rather than
assumed from a generic stage. Civil, criminal, election, customary, and
administrative proceedings may need additional workflows and fields.

Use the litigation detail update endpoint for stage changes and the judgment,
settlement, and appeal endpoints for those case events. Include
`lifecycleReason` when a change needs an explanatory audit note.
