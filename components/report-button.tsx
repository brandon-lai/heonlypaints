"use client"

import { Flag } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

export function ReportButton({ id }: { id: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function report() {
    setPending(true)
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      })
      if (res.status === 429) toast("Too many reports from this device. Try again later.")
      else if (!res.ok) toast("Unable to send the report. Check your connection and try again.")
      else {
        toast("Painting reported.")
        router.refresh()
      }
      setOpen(false)
    } catch {
      toast("Unable to send the report. Check your connection and try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="ghost" size="sm" className="-ms-3.5 text-muted-foreground hover:text-foreground" />}>
        <Flag />
        Report
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Report this painting?</AlertDialogTitle>
          <AlertDialogDescription>
            It leaves the Salon right away. If other people report it too, its question comes off the placard, and then the painting comes down.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button onClick={report} disabled={pending} aria-busy={pending || undefined}>
            Report painting
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
