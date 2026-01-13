import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { FakeAccountService } from './account/fake-account.service';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    // Включаем CORS
    app.enableCors({
        origin: 'http://localhost:4200', // Разрешаем запросы только с этого домена
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', // Разрешённые методы
        credentials: true, // Если требуется передача cookie
    });

    await app.listen(3000);
}
bootstrap();
