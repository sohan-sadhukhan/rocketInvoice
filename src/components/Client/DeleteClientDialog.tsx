"use client";

import { Button } from "@/components/shadcnui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcnui/dialog";
import { deleteClient } from "@/server/client/deleteClient";
import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";
import type { ClientListItem } from "@/server/client/getClients";

type DeletableClient = ClientListItem[number];

type DeleteClientDialogProps = {
  client: DeletableClient | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: (clientId: string) => void;
};

const DeleteClientDialog = ({
  client,
  onOpenChange,
  onDeleted,
}: DeleteClientDialogProps) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!client || isDeleting) return;

    setIsDeleting(true);
    try {
      const result = await deleteClient(client.id);
      if (!result.success) {
        toast.error(result.error ?? "Failed to delete client");
        return;
      }

      onDeleted(client.id);
      toast.success("Client deleted successfully");
      onOpenChange(false);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      open={client !== null}
      onOpenChange={(open) => {
        if (!isDeleting) onOpenChange(open);
      }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-lg">
        <DialogHeader>
          <DialogTitle>Delete client?</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete {client?.name}? Existing invoices
            will be preserved.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={handleDelete}>
            {isDeleting ?
              <>
                <Loader2Icon className="animate-spin" /> Deleting...
              </>
            : "Yes, delete client"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteClientDialog;
