import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlogController } from './blog.controller';
import { BlogAdminController } from './blog.admin.controller';
import { BlogService } from './blog.service';
import { BlogRepository } from './blog.repository';
import { BlogTopic } from './entities/blog-topic.entity';
import { BlogArticle } from './entities/blog-article.entity';
import { BlogComment } from './entities/blog-comment.entity';
import { BlogLike } from './entities/blog-like.entity';
import { BlogFavorite } from './entities/blog-favorite.entity';
import { AdminGuard } from '@app/common/guards/admin.guard';
import { User } from '@app/entities/user.entity';
import { UserRole } from '@app/modules/auth/entities/user-role.entity';
import { Role } from '@app/modules/auth/entities/role.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BlogTopic,
      BlogArticle,
      BlogComment,
      BlogLike,
      BlogFavorite,
      User,
      UserRole,
      Role,
    ]),
  ],
  controllers: [BlogController, BlogAdminController],
  providers: [BlogService, BlogRepository, AdminGuard],
  exports: [BlogService],
})
export class BlogModule implements OnModuleInit {
  constructor(private readonly blogService: BlogService) {}

  async onModuleInit() {
    await this.blogService.ensureTables();
  }
}
