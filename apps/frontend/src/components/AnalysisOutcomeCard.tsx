import {
  Alert,
  Button,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Panel } from "./Panel";

interface AnalysisOutcomeCardProps {
  decision: "PROCEED_TO_MVP" | "HOLD" | "CANCEL";
  summary: string;
  confidence: "LOW" | "MEDIUM" | "HIGH";
  confirmed?: boolean;
  confirmDisabled?: boolean;
  disabled?: boolean;
  onDecisionChange: (value: "PROCEED_TO_MVP" | "HOLD" | "CANCEL") => void;
  onSummaryChange: (value: string) => void;
  onConfidenceChange: (value: "LOW" | "MEDIUM" | "HIGH") => void;
  onConfirm: () => void;
}

export function AnalysisOutcomeCard({
  decision,
  summary,
  confidence,
  confirmed,
  confirmDisabled,
  disabled,
  onDecisionChange,
  onSummaryChange,
  onConfidenceChange,
  onConfirm,
}: AnalysisOutcomeCardProps) {
  return (
    <Panel>
      <Stack spacing={2}>
        <Stack spacing={0.5}>
          <Typography variant="subtitle1">Decision Gate</Typography>
          <Typography color="text.secondary">
            Capture the analysis outcome before moving to PMV.
          </Typography>
        </Stack>

        {confirmed && (
          <Alert severity="success">
            Analysis outcome recorded. Ready to proceed to MVP when backend is enabled.
          </Alert>
        )}

        <FormControl>
          <FormLabel>Decision</FormLabel>
          <RadioGroup
            row
            value={decision}
            onChange={(event) => onDecisionChange(event.target.value as "PROCEED_TO_MVP" | "HOLD" | "CANCEL")}
          >
            <FormControlLabel value="PROCEED_TO_MVP" control={<Radio />} label="Proceed to MVP" disabled={disabled} />
            <FormControlLabel value="HOLD" control={<Radio />} label="Hold" disabled={disabled} />
            <FormControlLabel value="CANCEL" control={<Radio />} label="Cancel" disabled={disabled} />
          </RadioGroup>
        </FormControl>

        <TextField
          label="Decision Summary"
          multiline
          minRows={3}
          value={summary}
          onChange={(event) => onSummaryChange(event.target.value)}
          required
          disabled={disabled}
        />

        <FormControl>
          <FormLabel>Confidence Level</FormLabel>
          <RadioGroup
            row
            value={confidence}
            onChange={(event) => onConfidenceChange(event.target.value as "LOW" | "MEDIUM" | "HIGH")}
          >
            <FormControlLabel value="LOW" control={<Radio />} label="Low" disabled={disabled} />
            <FormControlLabel value="MEDIUM" control={<Radio />} label="Medium" disabled={disabled} />
            <FormControlLabel value="HIGH" control={<Radio />} label="High" disabled={disabled} />
          </RadioGroup>
        </FormControl>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="flex-end">
          <Button variant="contained" onClick={onConfirm} disabled={confirmDisabled || !summary.trim() || disabled}>
            Confirm Analysis Outcome
          </Button>
        </Stack>
      </Stack>
    </Panel>
  );
}
