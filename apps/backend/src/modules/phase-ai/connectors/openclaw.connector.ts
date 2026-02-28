import { Injectable } from '@nestjs/common';

@Injectable()
export class OpenClawConnector {
  describeCapabilities() {
    return {
      id: 'openclaw',
      label: 'OpenClaw Connector',
      status: 'STUB_READY',
      requires_user_approval: true,
      operations: [
        'task_planning_assist',
        'execution_playbook_generation',
        'delivery_checklist_synthesis',
      ],
    };
  }
}

