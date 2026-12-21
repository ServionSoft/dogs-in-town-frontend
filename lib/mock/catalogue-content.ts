import type { Id } from "@/lib/types"

/** Photos and "what's included" copy taken from the current portal (bookings.dogsintown.com.au). */
export const CATEGORY_IMAGES: Record<Id, string> = {
  intro: "/catalogue/category-intro.png",
  playcare: "/catalogue/category-playcare.png",
  adventures: "/catalogue/category-adventures.png",
  boarding: "/catalogue/category-boarding.png",
  "tidy-up": "/catalogue/category-tidy-up.png",
  "full-groom": "/catalogue/category-full-groom.png",
  "wash-long": "/catalogue/category-wash-long.png",
  "wash-short": "/catalogue/category-wash-short.png",
  "nails-ears-teeth": "/catalogue/category-nails-ears-teeth.png",
  pawties: "/catalogue/category-pawties.png",
  "puppy-yoga": "/catalogue/category-puppy-yoga.jpg",
}

export const CATEGORY_DETAILS: Record<Id, string[]> = {
  intro: [
    "Think of it as a fun and gentle intro where your doggie gets to explore, meet new friends, and feel safe in our care.",
    "Up to 4-hour play and observation session.",
    "If they're happy and settled, they can stay for the rest of the day (just a small daycare fee).",
    "A First Report Card with notes from our team, plus Insta videos.",
    "All doggies must wear a name tag.",
  ],
  playcare: [
    "A full day of fun, socialising and enrichment in a safe, supervised environment. Your doggy enjoys playtime, rest breaks and lots of love from our trained team.",
    "Add grooming, adventures, walkies or retail treats to their day for the ultimate experience.",
    "Transport is available in selected areas: pick-up from your place between 7am and 9am, drop-off between 2pm and 5pm.",
  ],
  adventures: [
    "Go on an energetic adventure and enjoy a fun-filled day. Playing is a sport after all!",
    "A 30-minute off-leash adventure at a fully enclosed, fenced park, followed by a full-day daycare program.",
    "Drop off before 9am and pick up no later than 6:30pm (a late fee applies).",
    "Adventure doggies from Edgecliff and Paddington spend time at our biggest facility (Marrickville or Alexandria, depending on the day) before returning to their location in the afternoon.",
  ],
  boarding: [
    "Cosy, cage-free, home-style boarding with trusted carers in real homes, not kennels. Your pup enjoys comfy beds, personalised care, and daycare during their stay.",
    "As a family-run business, we send daily updates by text or Instagram.",
    "Check-in and check-out details are provided on booking. All dogs must complete an Intro Assessment and wear a safe collar with ID.",
  ],
  "tidy-up": [
    "Perfect for keeping your pup fresh between full grooms.",
    "Includes a hydro bath, fluffed dry, brushing, nail clipping, ear cleaning, and a hygiene trim around the eyes, paws and private areas.",
    "Extra charges may apply for matting or long coats. Late pick-ups may incur a fee.",
  ],
  "full-groom": [
    "A hydro bath with premium shampoo and conditioner, nails trimmed, ears cleaned, fluffed dry and brushed.",
    "A trim all over the body and legs, with the head and tail styled by hand with scissors for the perfect finishing touch.",
    "Appointments typically take 2 to 4 hours. Extra charges may apply for matting or long coats.",
  ],
  "wash-long": [
    "Perfect for long-haired pups who need a regular refresh.",
    "Includes a hydro bath with premium shampoo and conditioner, fluffed dry, combed and brushed, nails clipped and ears cleaned.",
    "Appointments usually take 2 to 4 hours depending on coat condition and behaviour. Extra charges may apply for de-matting or difficult coats.",
  ],
  "wash-short": [
    "For short-haired pups who need a quick refresh.",
    "Includes a hydro bath with premium shampoo and conditioner, rinse, nails clipped, ears cleaned, and a gentle hand blow-dry.",
  ],
  "nails-ears-teeth": [
    "Nail clip, ear clean and teeth brush for a fresh, happy pup.",
    "Teeth brushing uses a dog-safe toothbrush and enzymatic toothpaste to remove surface plaque and freshen breath. It is a maintenance service, not a deep dental clean, and does not replace veterinary dental care.",
  ],
  pawties: [
    "A special day, just for your dog, full of fun, cake and wagging tails.",
    "Includes a social media invitation, balloons and birthday hats, and professional photos with DogMates.",
    "10% off grooming appointments on the day of the pawty.",
    "Dogs attending a birthday or theme pawty pay the full-day Day Care rate. Book at least one week in advance.",
  ],
  "puppy-yoga": [
    "Stretch, relax and cuddle puppies all in one session.",
    "Hosted at Dogs in Town Marrickville in collaboration with Paws & Me: a feel-good class where yoga meets puppy playtime.",
    "Perfect for all levels, and guaranteed to boost your mood.",
  ],
}
