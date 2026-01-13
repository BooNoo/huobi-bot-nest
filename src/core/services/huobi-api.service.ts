import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import * as crypto from 'crypto';
import * as https from 'https';
import * as moment from 'moment';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class HuobiApiService {
    private readonly hostname = 'api.huobi.pro'
    private readonly apiKey: string;
    private readonly secretKey: string;

    constructor(private readonly configService: ConfigService) {
        this.apiKey = this.configService.get<string>('HUOBI_API_KEY');
        this.secretKey = this.configService.get<string>('HUOBI_SECRET_KEY');
    }

    async apiCall(
        method: 'GET' | 'POST',
        path: string,
        params: Record<string, any> = {},
        body: Record<string, any> = {},
    ): Promise<any> {
        const signedParams = this.signRequest(method, path, params);

        const queryString = Object.entries(signedParams)
            .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
            .join('&');

        const urlPath = `${path}?${queryString}`;
        const options = {
            hostname: this.hostname,
            port: 443,
            path: urlPath,
            method,
            headers: {
                'Content-Type': 'application/json',
            },
        };

        if (method === 'POST' && Object.keys(body).length > 0) {
            options.headers['Content-Length'] = Buffer.byteLength(JSON.stringify(body));
        }

        return await new Promise((resolve, reject) => {
            const req = https.request(options, (res) => {
                let data = '';

                res.on('data', (chunk) => {
                    data += chunk;
                });

                res.on('end', () => {
                    try {
                        const json = JSON.parse(data);
                        if (json.status === 'error') {
                            reject(new HttpException(json['err-msg'], HttpStatus.BAD_REQUEST));
                        } else {
                            resolve(json);
                        }
                    } catch (error) {
                        reject(
                            new HttpException(
                                'Invalid JSON response',
                                HttpStatus.INTERNAL_SERVER_ERROR,
                            ),
                        );
                    }
                });
            });

            req.on('error', (error) => {
                reject(new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR));
            });

            if (method === 'POST' && Object.keys(body).length > 0) {
                req.write(JSON.stringify(body));
            }

            req.end();
        });
    }

    private signRequest(
        method: string,
        path: string,
        params: Record<string, any>,
    ): Record<string, any> {
        const timestamp = moment().utc().format('YYYY-MM-DDTHH:mm:ss');
        const sortedParams = {
            AccessKeyId: this.apiKey,
            SignatureMethod: 'HmacSHA256',
            SignatureVersion: '2',
            Timestamp: timestamp,
            ...params,
        };

        const queryString = Object.keys(sortedParams)
            .sort()
            .map((key) => `${key}=${encodeURIComponent(sortedParams[key])}`)
            .join('&');

        const payload = `${method}\n${this.hostname}\n${path}\n${queryString}`;

        const signature = crypto
            .createHmac('sha256', this.secretKey)
            .update(payload)
            .digest('base64');

        return {
            ...sortedParams,
            Signature: signature,
        };
    }
}
