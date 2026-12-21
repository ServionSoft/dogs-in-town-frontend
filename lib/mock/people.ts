import { addDays, MOCK_TODAY, sydneyDateTime } from "@/lib/mock/dates"
import type { Random } from "@/lib/mock/random"
import type {
  CardBrand,
  Client,
  Dog,
  DogFlag,
  IntroStatus,
  PaymentMethod,
  TransportZone,
} from "@/lib/types"

export const TRANSPORT_ZONES: TransportZone[] = [
  {
    id: "zone-alexandria",
    hubSiteId: "alexandria",
    name: "Alexandria run",
    suburbs: ["Alexandria", "Erskineville", "Redfern", "Newtown", "St Peters"],
  },
  {
    id: "zone-marrickville",
    hubSiteId: "marrickville",
    name: "Marrickville run",
    suburbs: ["Marrickville", "Dulwich Hill", "Stanmore", "Petersham", "Enmore"],
  },
  {
    id: "zone-zetland",
    hubSiteId: "zetland",
    name: "Zetland run",
    suburbs: ["Zetland", "Waterloo", "Rosebery", "Beaconsfield", "Kensington"],
  },
]

const SUBURBS_BY_SITE: Record<string, { suburb: string; postcode: string }[]> = {
  alexandria: [
    { suburb: "Alexandria", postcode: "2015" },
    { suburb: "Erskineville", postcode: "2043" },
    { suburb: "Redfern", postcode: "2016" },
    { suburb: "Newtown", postcode: "2042" },
  ],
  marrickville: [
    { suburb: "Marrickville", postcode: "2204" },
    { suburb: "Dulwich Hill", postcode: "2203" },
    { suburb: "Stanmore", postcode: "2048" },
    { suburb: "Petersham", postcode: "2049" },
  ],
  paddington: [
    { suburb: "Paddington", postcode: "2021" },
    { suburb: "Surry Hills", postcode: "2010" },
    { suburb: "Darlinghurst", postcode: "2010" },
  ],
  edgecliff: [
    { suburb: "Edgecliff", postcode: "2027" },
    { suburb: "Double Bay", postcode: "2028" },
    { suburb: "Bondi Junction", postcode: "2022" },
  ],
  zetland: [
    { suburb: "Zetland", postcode: "2017" },
    { suburb: "Waterloo", postcode: "2017" },
    { suburb: "Rosebery", postcode: "2018" },
    { suburb: "Kensington", postcode: "2033" },
  ],
}

const FIRST_NAMES = [
  "Emma", "Liam", "Olivia", "Noah", "Ava", "Jack", "Mia", "William", "Chloe", "James",
  "Sophie", "Lucas", "Grace", "Henry", "Zoe", "Oscar", "Ruby", "Leo", "Isla", "Thomas",
  "Harper", "Charlie", "Ella", "Max", "Lily", "Ethan", "Matilda", "Archie", "Amelia", "Hugo",
]

const LAST_NAMES = [
  "Smith", "Nguyen", "Brown", "Wilson", "Taylor", "Martin", "Anderson", "Thompson", "White", "Kelly",
  "Harris", "Walker", "Ryan", "Lee", "Clarke", "Murphy", "Hughes", "Wright", "Patel", "Robinson",
]

const STREETS = [
  "Botany Road", "King Street", "Crown Street", "Bourke Street", "Elizabeth Street",
  "Victoria Road", "Illawarra Road", "Glenmore Road", "Oxford Street", "Epsom Road",
]

type BreedSeed = { breed: string; minKg: number; maxKg: number; longCoat: boolean }

const BREEDS: BreedSeed[] = [
  { breed: "Cavoodle", minKg: 5, maxKg: 10, longCoat: true },
  { breed: "Groodle", minKg: 20, maxKg: 35, longCoat: true },
  { breed: "Labrador Retriever", minKg: 25, maxKg: 36, longCoat: false },
  { breed: "French Bulldog", minKg: 9, maxKg: 14, longCoat: false },
  { breed: "Border Collie", minKg: 14, maxKg: 22, longCoat: true },
  { breed: "Golden Retriever", minKg: 25, maxKg: 34, longCoat: true },
  { breed: "Maltese Shih Tzu", minKg: 3, maxKg: 7, longCoat: true },
  { breed: "Staffordshire Bull Terrier", minKg: 12, maxKg: 17, longCoat: false },
  { breed: "Australian Shepherd", minKg: 18, maxKg: 29, longCoat: true },
  { breed: "Dachshund", minKg: 4, maxKg: 9, longCoat: false },
  { breed: "Bernese Mountain Dog", minKg: 38, maxKg: 50, longCoat: true },
  { breed: "Kelpie", minKg: 14, maxKg: 20, longCoat: false },
  { breed: "Toy Poodle", minKg: 2.5, maxKg: 4, longCoat: true },
  { breed: "Greyhound", minKg: 26, maxKg: 34, longCoat: false },
]

const DOG_NAMES = [
  "Bella", "Max", "Luna", "Charlie", "Coco", "Teddy", "Milo", "Daisy", "Archie", "Rosie",
  "Ollie", "Lola", "Buddy", "Molly", "Alfie", "Ruby", "Winston", "Pepper", "Biscuit", "Hazel",
  "Ziggy", "Nala", "Bear", "Poppy", "Louie", "Willow", "Frankie", "Maple", "Rocket", "Peanut",
]

const VET_CLINICS = [
  "Inner West Vet Hospital",
  "Eastern Suburbs Animal Clinic",
  "Redfern Vet Centre",
  "Paddington Pet Clinic",
]

const HAIRCUT_NOTES = [
  "Teddy bear trim, keep ears long.",
  "Short all over (10 mm), round face.",
  "Tidy only — keep coat length, trim feet and hygiene.",
  "Puppy cut, leave tail fluffy.",
  "",
]

const FLAG_OPTIONS: DogFlag[] = [
  { type: "behaviour", label: "Nervous with loud dryers" },
  { type: "behaviour", label: "Resource guards toys" },
  { type: "behaviour", label: "Escape artist — check gates" },
  { type: "medical", label: "Allergic to chicken" },
  { type: "medical", label: "Arthritis — no stairs" },
  { type: "medical", label: "On daily thyroid medication" },
]

const CARD_BRANDS: CardBrand[] = ["visa", "visa", "mastercard", "mastercard", "amex"]

export type PeopleData = {
  clients: Client[]
  dogs: Dog[]
  paymentMethods: PaymentMethod[]
}

export function generatePeople(random: Random, clientCount = 40): PeopleData {
  const clients: Client[] = []
  const dogs: Dog[] = []
  const paymentMethods: PaymentMethod[] = []
  const siteIds = Object.keys(SUBURBS_BY_SITE)

  for (let index = 0; index < clientCount; index += 1) {
    const clientId = `client-${String(index + 1).padStart(3, "0")}`
    const firstName = FIRST_NAMES[index % FIRST_NAMES.length]
    const lastName = random.pick(LAST_NAMES)
    const homeSiteId = siteIds[index % siteIds.length]
    const location = random.pick(SUBURBS_BY_SITE[homeSiteId])
    const createdDaysAgo = random.int(10, 900)

    clients.push({
      id: clientId,
      firstName,
      lastName,
      email: `${firstName}.${lastName}${index + 1}@example.com`.toLowerCase(),
      phone: `04${random.digits(2)} ${random.digits(3)} ${random.digits(3)}`,
      address: {
        line1: `${random.int(1, 240)} ${random.pick(STREETS)}`,
        suburb: location.suburb,
        postcode: location.postcode,
        state: "NSW",
      },
      homeSiteId,
      emergencyContact: {
        name: `${random.pick(FIRST_NAMES)} ${lastName}`,
        phone: `04${random.digits(2)} ${random.digits(3)} ${random.digits(3)}`,
      },
      marketingConsent: random.chance(0.7),
      photoConsent: random.chance(0.8),
      acuityClientId: `mock-acuity-client-${70000 + index}`,
      createdAt: sydneyDateTime(addDays(MOCK_TODAY, -createdDaysAgo), 10),
      notes: random.chance(0.15) ? "Prefers SMS over email." : "",
    })

    const dogCount = random.weighted([
      [1, 70],
      [2, 25],
      [3, 5],
    ] as const)

    for (let dogIndex = 0; dogIndex < dogCount; dogIndex += 1) {
      const breed = random.pick(BREEDS)
      const weightKg = Math.round((breed.minKg + random.next() * (breed.maxKg - breed.minKg)) * 10) / 10
      const ageYears = random.weighted([
        [1, 20],
        [3, 35],
        [6, 30],
        [11, 15],
      ] as const)
      const introStatus: IntroStatus =
        createdDaysAgo < 20
          ? random.pick<IntroStatus>(["not_booked", "booked"])
          : random.weighted<IntroStatus>([
              ["passed", 90],
              ["not_suitable", 4],
              ["booked", 6],
            ])

      dogs.push({
        id: `dog-${String(dogs.length + 1).padStart(3, "0")}`,
        clientId,
        name: DOG_NAMES[(index * 3 + dogIndex) % DOG_NAMES.length],
        breed: breed.breed,
        sex: random.chance(0.5) ? "male" : "female",
        weightKg,
        birthDate: addDays(MOCK_TODAY, -(ageYears * 365 + random.int(0, 300))),
        desexed: random.chance(0.85),
        medications: random.chance(0.15) ? "Apoquel 16 mg daily" : "",
        fleaTreatment: random.pick(["NexGard Spectra monthly", "Simparica Trio monthly", "Bravecto every 3 months"]),
        vet: { clinic: random.pick(VET_CLINICS), phone: `02 9${random.digits(3)} ${random.digits(4)}` },
        haircutNotes: breed.longCoat ? random.pick(HAIRCUT_NOTES) : "",
        photoUrl: null,
        documents: [],
        introStatus,
        flags: random.chance(0.2) ? random.sample(FLAG_OPTIONS, random.int(1, 2)) : [],
      })
    }

    if (random.chance(0.88)) {
      paymentMethods.push({
        id: `pm-${clientId}`,
        clientId,
        stripePaymentMethodId: `pm_mock_${random.digits(14)}`,
        brand: random.pick(CARD_BRANDS),
        last4: random.digits(4),
        expMonth: random.int(1, 12),
        expYear: 2027 + random.int(0, 4),
        isDefault: true,
        consentVersion: "tc-2026-03",
        consentAt: sydneyDateTime(addDays(MOCK_TODAY, -random.int(1, 200)), 9),
      })
    }
  }

  return { clients, dogs, paymentMethods }
}
