import { EmptyWall } from "@/components/empty-wall"
import { GalleryFooter, GalleryHeader } from "@/components/gallery-chrome"

export default function NotFound() {
  return (
    <div data-theme="gallery" className="flex min-h-dvh flex-col">
      <GalleryHeader />
      <EmptyWall title="This canvas is blank." body="Monsieur Monet never painted anything here.">
        <div aria-hidden="true" className="aspect-[4/3] w-48 rounded-canvas bg-canvas-ground shadow-hang sm:w-64" />
      </EmptyWall>
      <GalleryFooter />
    </div>
  )
}
