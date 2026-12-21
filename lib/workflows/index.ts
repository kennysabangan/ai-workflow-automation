import { invoiceWorkflow } from "./invoice";
import { leadWorkflow } from "./lead";
import { onboardingWorkflow } from "./onboarding";
import { supportWorkflow } from "./support";

export const WORKFLOWS = [leadWorkflow, invoiceWorkflow, supportWorkflow, onboardingWorkflow];
