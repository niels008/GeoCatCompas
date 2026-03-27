import xmlrpc from 'xmlrpc-lite';

interface OdooConfig {
  url: string;
  db: string;
  username: string;
  password: string;
  uid?: number;
}

export class OdooClient {
  private config: OdooConfig;

  constructor(config: OdooConfig) {
    this.config = config;
  }

  async authenticate(): Promise<number> {
    try {
      const client = new xmlrpc(`${this.config.url}/xmlrpc/2/common`);
      const uid = await client.call('authenticate', null, [
        this.config.db,
        this.config.username,
        this.config.password,
        {},
      ]);

      this.config.uid = uid;
      return uid;
    } catch (error) {
      console.error('Odoo authentication failed:', error);
      throw new Error('Failed to authenticate with Odoo');
    }
  }

  async searchReadMessages(
    domain: any[] = [],
    fields: string[] = [
      'id',
      'subject',
      'body',
      'date',
      'author_id',
      'email_from',
      'message_type',
      'model',
      'res_id',
    ],
    limit: number = 1000,
  ): Promise<any[]> {
    if (!this.config.uid) {
      await this.authenticate();
    }

    try {
      const client = new xmlrpc(`${this.config.url}/xmlrpc/2/object`);

      // Search for messages
      const ids = await client.call('execute_kw', null, [
        this.config.db,
        this.config.uid,
        this.config.password,
        'mail.message',
        'search',
        domain,
        0,
        limit,
      ]);

      if (!ids || ids.length === 0) {
        return [];
      }

      // Read message details
      const messages = await client.call('execute_kw', null, [
        this.config.db,
        this.config.uid,
        this.config.password,
        'mail.message',
        'read',
        ids,
        fields,
      ]);

      return messages;
    } catch (error) {
      console.error('Failed to fetch Odoo messages:', error);
      throw new Error('Failed to fetch messages from Odoo');
    }
  }

  async searchMessages(
    searchTerm: string = '',
    messageTypes: string[] = ['email', 'comment'],
    limit: number = 100,
  ): Promise<any[]> {
    const domain: any[] = [];

    if (searchTerm) {
      domain.push('|');
      domain.push(['subject', 'ilike', `%${searchTerm}%`]);
      domain.push(['body', 'ilike', `%${searchTerm}%`]);
    }

    if (messageTypes && messageTypes.length > 0) {
      domain.push('message_type');
      domain.push('in');
      domain.push(messageTypes);
    }

    return this.searchReadMessages(
      domain,
      [
        'id',
        'subject',
        'body',
        'date',
        'author_id',
        'email_from',
        'message_type',
        'model',
        'res_id',
        'starred',
      ],
      limit,
    );
  }

  async getRecentMessages(days: number = 30, limit: number = 500): Promise<any[]> {
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() - days);

    const domain = [['date', '>=', dateThreshold.toISOString().split('T')[0] + ' 00:00:00']];

    return this.searchReadMessages(
      domain,
      [
        'id',
        'subject',
        'body',
        'date',
        'author_id',
        'email_from',
        'message_type',
        'model',
        'res_id',
      ],
      limit,
    );
  }

  async getModelMessages(model: string = 'mail.channel', limit: number = 500): Promise<any[]> {
    const domain = [['model', '=', model]];

    return this.searchReadMessages(
      domain,
      ['id', 'subject', 'body', 'date', 'author_id', 'email_from', 'message_type', 'res_id'],
      limit,
    );
  }
}

export async function testOdooConnection(
  config: OdooConfig,
): Promise<{ success: boolean; uid?: number; error?: string }> {
  try {
    const client = new OdooClient(config);
    const uid = await client.authenticate();
    return { success: true, uid };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}
