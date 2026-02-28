import { Injectable } from '@nestjs/common';

@Injectable()
export class ExternalApiConnector {
  describeCapabilities() {
    return {
      id: 'external_api',
      label: 'External API Toolkit',
      status: 'STUB_READY',
      requires_user_approval: true,
      operations: [
        'market_research_query',
        'cost_estimation_lookup',
        'calendar_sync_probe',
        'stakeholder_directory_lookup',
      ],
    };
  }
}

