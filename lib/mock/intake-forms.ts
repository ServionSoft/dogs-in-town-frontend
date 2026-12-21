import type { IntakeQuestion, ServiceLine } from "@/lib/types"

const RUPERT = ["No", "Arriving with Rupert Pet Rides", "Departing with Rupert Pet Rides", "Both ways"]

type Seed = Omit<IntakeQuestion, "id" | "serviceLine" | "sortOrder" | "hidden" | "description" | "options" | "perBooking"> & {
  description?: string
  options?: string[]
  perBooking?: boolean
}

function line(serviceLine: ServiceLine, seeds: Seed[]): IntakeQuestion[] {
  return seeds.map((seed, index) => ({
    id: `${serviceLine}:${seed.questionKey}`,
    serviceLine,
    questionKey: seed.questionKey,
    label: seed.label,
    kind: seed.kind,
    required: seed.required,
    options: seed.options ?? [],
    description: seed.description ?? "",
    perBooking: seed.perBooking ?? false,
    hidden: false,
    sortOrder: index + 1,
  }))
}

export const INTAKE_QUESTIONS: IntakeQuestion[] = [
  ...line("intro", [
    { questionKey: "notes", label: "Anything we should know?", kind: "textarea", required: false, description: "Behaviour, anxieties or play style." },
  ]),
  ...line("playcare", [
    { questionKey: "medications", label: "Medications today", kind: "text", required: false },
  ]),
  ...line("adventures", [
    { questionKey: "medications", label: "Medications today", kind: "text", required: false },
  ]),
  ...line("grooming", [
    { questionKey: "haircut", label: "Haircut style", kind: "textarea", required: true },
    { questionKey: "last-cut-here", label: "Was the last cut done here?", kind: "select", required: true, options: ["Yes", "No"] },
    { questionKey: "rupert", label: "Rupert Pet Rides", kind: "select", required: true, options: RUPERT },
    { questionKey: "photo", label: "Reference photo", kind: "photo", required: false, description: "Optional. A photo of the cut you'd like helps the groomer." },
  ]),
  ...line("boarding", [
    { questionKey: "feeding", label: "Feeding instructions", kind: "textarea", required: true },
    { questionKey: "medications", label: "Medications", kind: "textarea", required: true, description: "Write \"None\" if there are none." },
    { questionKey: "vet", label: "Vet clinic and phone", kind: "text", required: true },
    { questionKey: "rupert", label: "Rupert Pet Rides", kind: "select", required: true, options: RUPERT },
  ]),
  ...line("pawties", [
    { questionKey: "guests", label: "Number of guest dogs", kind: "text", required: true, perBooking: true },
    { questionKey: "theme", label: "Theme", kind: "text", required: false, perBooking: true },
  ]),
]
