import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserListItemResponseDto } from '../dto/user-response.dto';
import { UsersService, type UserListItem } from '../users.service';

@ApiTags('Users')
@Controller({
  path: 'users',
  version: '1',
})
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOkResponse({ type: UserListItemResponseDto, isArray: true })
  @Get()
  @ApiOperation({ summary: 'List public-safe users' })
  findAll(): Promise<UserListItem[]> {
    return this.usersService.findAll();
  }
}
