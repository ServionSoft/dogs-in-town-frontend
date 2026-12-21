import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { initials } from "@/lib/format"
import type { Dog } from "@/lib/types"

type DogAvatarProps = {
  dog: Pick<Dog, "name" | "photoUrl">
  size?: "sm" | "default" | "lg"
}

export function DogAvatar({ dog, size = "default" }: DogAvatarProps) {
  return (
    <Avatar size={size}>
      {dog.photoUrl ? <AvatarImage src={dog.photoUrl} alt={dog.name} /> : null}
      <AvatarFallback>{initials(dog.name)}</AvatarFallback>
    </Avatar>
  )
}
