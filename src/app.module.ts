import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ApiKeyMiddleware } from './middleware/api-key.middleware.js';
import { UserModule } from './user/user.module.js';
import { UserController } from './user/user.controller.js';

@Module({
  imports: [UserModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  // configure middleware for user routes 
  configure(consumer: MiddlewareConsumer) {
    // consumer.apply(ApiKeyMiddleware).forRoutes('*'); - U will use the wildcard if U want it applied to all controllers
    consumer.apply(ApiKeyMiddleware).forRoutes(UserController);
  }
}
