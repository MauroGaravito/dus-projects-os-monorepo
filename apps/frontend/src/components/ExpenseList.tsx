import { useMemo, useState } from "react";
import {
  Button,
  Card,
  CardContent,
  Divider,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import { Expense } from "../types/expense";
import { ExpenseForm } from "./ExpenseForm";

interface ExpenseListProps {
  expenses: Expense[];
  onCreate: (values: { amount: number; category: string; description: string; phase_id?: string }) => void;
  onUpdate: (expenseId: string, values: { amount?: number; category?: string; description?: string; phase_id?: string }) => void;
  onApprove: (expenseId: string) => void;
  onReject: (expenseId: string, reason: string) => void;
  onPay: (expenseId: string) => void;
  busy?: boolean;
}

function formatAmount(value: number | string | undefined) {
  if (value === undefined || value === null) {
    return "-";
  }
  return typeof value === "string" ? value : value.toFixed(2);
}

export function ExpenseList({ expenses, onCreate, onUpdate, onApprove, onReject, onPay, busy }: ExpenseListProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectExpenseId, setRejectExpenseId] = useState("");

  const totals = useMemo(() => {
    let total = 0;
    let approved = 0;
    let paid = 0;

    expenses.forEach((expense) => {
      const amount = Number(expense.amount);
      if (!Number.isFinite(amount)) {
        return;
      }
      total += amount;
      if (expense.state === "APPROVED") {
        approved += amount;
      }
      if (expense.state === "PAID") {
        paid += amount;
      }
    });

    return { total, approved, paid };
  }, [expenses]);

  const openCreate = () => {
    setEditingExpense(null);
    setFormOpen(true);
  };

  const openEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormOpen(true);
  };

  const handleSave = (values: { amount: number; category: string; description: string; phase_id?: string }) => {
    if (editingExpense) {
      onUpdate(editingExpense.expense_id, values);
    } else {
      onCreate(values);
    }
    setFormOpen(false);
  };

  const openReject = (expenseId: string) => {
    setRejectExpenseId(expenseId);
    setRejectReason("");
    setRejectOpen(true);
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      return;
    }
    onReject(rejectExpenseId, rejectReason.trim());
    setRejectOpen(false);
  };

  const approvedRatio = totals.total > 0 ? (totals.approved / totals.total) * 100 : 0;
  const paidRatio = totals.total > 0 ? (totals.paid / totals.total) * 100 : 0;

  return (
    <Stack spacing={2}>
      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
              <Typography variant="h6">Expenses</Typography>
              <Button variant="contained" onClick={openCreate} disabled={busy}>
                New Expense
              </Button>
            </Stack>
            <Divider />
            <Stack spacing={1}>
              <Typography variant="subtitle2">Approved vs Total</Typography>
              <LinearProgress variant="determinate" value={approvedRatio} />
              <Typography color="text.secondary">Approved: {totals.approved.toFixed(2)}</Typography>
            </Stack>
            <Stack spacing={1}>
              <Typography variant="subtitle2">Paid vs Total</Typography>
              <LinearProgress variant="determinate" value={paidRatio} color="secondary" />
              <Typography color="text.secondary">Paid: {totals.paid.toFixed(2)}</Typography>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {expenses.length ? (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Description</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>State</TableCell>
              <TableCell>Phase</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {expenses.map((expense) => {
              const canEdit = expense.state === "DRAFT";
              const canApprove = expense.state === "DRAFT";
              const canReject = expense.state === "DRAFT";
              const canPay = expense.state === "APPROVED";

              return (
                <TableRow key={expense.expense_id}>
                  <TableCell>{expense.description}</TableCell>
                  <TableCell>{expense.category}</TableCell>
                  <TableCell>{formatAmount(expense.amount)}</TableCell>
                  <TableCell>{expense.state}</TableCell>
                  <TableCell>{expense.phase_id ?? "-"}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button size="small" onClick={() => openEdit(expense)} disabled={!canEdit || busy}>
                        Edit
                      </Button>
                      <Button size="small" onClick={() => onApprove(expense.expense_id)} disabled={!canApprove || busy}>
                        Approve
                      </Button>
                      <Button size="small" onClick={() => openReject(expense.expense_id)} disabled={!canReject || busy}>
                        Reject
                      </Button>
                      <Button size="small" onClick={() => onPay(expense.expense_id)} disabled={!canPay || busy}>
                        Pay
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <Typography color="text.secondary">No expenses found.</Typography>
      )}

      <ExpenseForm
        open={formOpen}
        initialExpense={editingExpense}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
      />

      <Dialog open={rejectOpen} onClose={() => setRejectOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reject Expense</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label="Rejection reason"
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectOpen(false)}>Cancel</Button>
          <Button onClick={handleReject} disabled={!rejectReason.trim()} variant="contained" color="error">
            Reject
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
