import { DataSource, type DataSourceOptions } from 'typeorm';
import { AuditModule } from './modules/audit/audit.module';
import { bindAuditContext } from './modules/audit/audit-context';
import { Module } from '@nestjs/common';
import { WorkflowsModule } from '@nestjs/workflows';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeormOptionsExample } from './database/typeorm-options.example';
import { APP_FILTER } from '@nestjs/core';
import { DatabaseExceptionFilter } from './common/filters/database-exception.filter';
import { AuthModule } from './modules/auth/auth.module';
import { BlockModule } from './modules/block/block.module';
import { BoundaryModule } from './modules/boundary/boundary.module';
import { GeometryModule } from './modules/geometry/geometry.module';
import { MapModule } from './modules/map/map.module';
import { OwnerModule } from './modules/owner/owner.module';
import { ParcelModule } from './modules/parcel/parcel.module';
import { UserRoleAssignmentsModule } from './modules/user-role-assignments/user-role-assignments.module';
import { ProjectModule } from './modules/project/project.module';
import { RolesModule } from './modules/roles/roles.module';
import { RegionModule } from './modules/region/region.module';
import { UsersModule } from './modules/users/users.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import tilesConfig from './modules/tiles/config';
import { TilesModule } from './modules/tiles/tiles.module';
import { FileServerModule } from './modules/file-server';
import { DocumentModule } from './modules/document/document.module';
import { TicketModule } from './modules/ticket/ticket.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [tilesConfig],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      // Every connection the app uses learns who the request acts for (created_by, audit log).
      dataSourceFactory: async (options) =>
        bindAuditContext(
          await new DataSource(options as DataSourceOptions).initialize(),
        ),
      useFactory: (configService: ConfigService) => {
        const host = configService.getOrThrow('DATABASE_HOST');
        const port = configService.getOrThrow('DATABASE_PORT');
        const username = configService.getOrThrow('DATABASE_USERNAME');
        const password = configService.getOrThrow('DATABASE_PASSWORD');
        const database = configService.getOrThrow('DATABASE_NAME');

        return typeormOptionsExample(host, port, username, password, database);
      },
    }),
    WorkflowsModule.forRoot({
      worker: {
        concurrency: 10, // instances this process executes at once
        leaseDuration: '30s', // how long a crashed process keeps its instances
        shutdownTimeout: '10s', // how long a deploy waits for running steps
      },
    }),
    AuthModule,
    GeometryModule,
    AuditModule,
    ProjectModule,
    BoundaryModule,
    MapModule,
    RegionModule,
    BlockModule,
    ParcelModule,
    OwnerModule,
    UsersModule,
    RolesModule,
    UserRoleAssignmentsModule,
    ScheduleModule.forRoot(),
    TilesModule,
    FileServerModule,
    DocumentModule,
    TicketModule
  ],
  providers: [{ provide: APP_FILTER, useClass: DatabaseExceptionFilter }],
})
export class AppModule {}
