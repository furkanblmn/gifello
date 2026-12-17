import { Global, Module } from '@nestjs/common';
import { UsersController } from './v1/users.controller';
import { UsersService } from './users.service';
import { ViewerContextService } from './viewer-context.service';

@Global()
@Module({
  controllers: [UsersController],
  providers: [UsersService, ViewerContextService],
  exports: [UsersService, ViewerContextService],
})
export class UsersModule {}
