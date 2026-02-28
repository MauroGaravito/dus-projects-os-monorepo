import { Injectable } from '@nestjs/common';

@Injectable()
export class VscodeConnector {
  describeCapabilities() {
    return {
      id: 'vscode_api',
      label: 'VSCode API',
      status: 'STUB_READY',
      requires_user_approval: true,
      operations: [
        'read_workspace_files',
        'open_symbols',
        'run_static_checks',
      ],
    };
  }
}

