import { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from "@mui/material";
import { Expense } from "../types/expense";

interface ExpenseFormProps {
  open: boolean;
  initialExpense?: Expense | null;
  onClose: () => void;
  onSave: (values: {
    amount: number;
    category: string;
    description: string;
    phase_id?: string;
  }) => void;
}

export function ExpenseForm({ open, initialExpense, onClose, onSave }: ExpenseFormProps) {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [phaseId, setPhaseId] = useState("");

  useEffect(() => {
    if (initialExpense) {
      setAmount(String(initialExpense.amount ?? ""));
      setCategory(initialExpense.category ?? "");
      setDescription(initialExpense.description ?? "");
      setPhaseId(initialExpense.phase_id ?? "");
    } else {
      setAmount("");
      setCategory("");
      setDescription("");
      setPhaseId("");
    }
  }, [initialExpense, open]);

  const handleSave = () => {
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return;
    }
    if (!category.trim() || !description.trim()) {
      return;
    }

    onSave({
      amount: parsed,
      category: category.trim(),
      description: description.trim(),
      phase_id: phaseId.trim() || undefined,
    });
  };

  const isValid = Number(amount) > 0 && category.trim().length > 0 && description.trim().length > 0;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{initialExpense ? "Edit Expense" : "New Expense"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label="Amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            type="number"
            inputProps={{ min: 0, step: "0.01" }}
          />
          <TextField
            label="Category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          />
          <TextField
            label="Description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            multiline
            minRows={2}
          />
          <TextField
            label="Phase ID (optional)"
            value={phaseId}
            onChange={(event) => setPhaseId(event.target.value)}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={!isValid}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
