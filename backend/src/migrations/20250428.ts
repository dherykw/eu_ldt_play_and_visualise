import { DataTypes, QueryInterface } from 'sequelize';

export const up = async ({ context }: { context: QueryInterface }) => {    
    // Create tables for all models
    
    // Municipality table
    await context.createTable('municipality', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        region: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        min_latitude: {
            type: DataTypes.FLOAT,
            allowNull: false,
        },
        min_longitude: {
            type: DataTypes.FLOAT,
            allowNull: false,
        },
        max_latitude: {
            type: DataTypes.FLOAT,
            allowNull: false,
        },
        max_longitude: {
            type: DataTypes.FLOAT,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    });
    
    // DataSource table
    await context.createTable('datasource', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    });
    
    // Municipality-DataSource junction table
    await context.createTable('municipality_datasource', {
        municipality_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
        datasource_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
    });
    
    // User-Municipality junction table
    await context.createTable('user_municipality', {
        user_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
        municipality_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
    });
    
    // DatalayerScope table
    await context.createTable('datalayer_scope', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        scope_type: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        municipality_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
    });
    
    // DataLayer table
    await context.createTable('datalayer', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        datasource_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        owner_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        scope_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        type_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        configuration: {
            type: DataTypes.JSONB,
            allowNull: false,
        },
    });
    
    // Map table
    await context.createTable('map', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        owner_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        scope_type: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        configuration: {
            type: DataTypes.JSONB,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    });
    
    // Map-Datalayer junction table
    await context.createTable('map_datalayer', {
        map_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
        datalayer_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
        display_order: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
    });
    
    // Plot table
    await context.createTable('plot', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        data_layer_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        association_type: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        plot_type: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        owner_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        configuration: {
            type: DataTypes.JSONB,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    });
    
    // Map-Plot junction table
    await context.createTable('map_plot', {
        map_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
        plot_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
        display_order: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
    });
    
    // Report table
    await context.createTable('report', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        map_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        content: {
            type: DataTypes.JSONB,
            allowNull: false,
        },
        owner_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        configuration: {
            type: DataTypes.JSONB,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    });
    
    // SecurityType table
    await context.createTable('security_type', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    });
    
    // SecurityConfiguration table
    await context.createTable('security_configuration', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        datasource_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        security_type_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        auth_server: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        client_id: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        client_secret: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    });
    
    // SourceType table
    await context.createTable('source_type', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    });
    
    // SourceConfiguration table
    await context.createTable('source_configuration', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        datasource_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        source_type_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        url: {
            type: DataTypes.STRING,
            allowNull: false,
        },
    });
    
    await context.createTable('cookie_policy', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        user_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        acceptance_datetime: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        municipality_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        cookie_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        updatedAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    });
    
    await context.createTable('cookie', {
        id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: DataTypes.UUIDV4,
        },
        content: {
            type: DataTypes.JSONB,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    });
    
    // Add foreign key constraints
    
    // Cookie policy constraints
    await context.sequelize.query(
        `ALTER TABLE cookie_policy
        DROP CONSTRAINT IF EXISTS "cookie_policy_cookie_fk";`
    );
    await context.addConstraint('cookie_policy', {
        fields: ['cookie_id'],
        type: 'foreign key',
        name: 'cookie_policy_cookie_fk',
        references: {
            table: 'cookie',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE cookie_policy
        DROP CONSTRAINT IF EXISTS "cookie_policy_municipality_fk";`
    );
    await context.addConstraint('cookie_policy', {
        fields: ['municipality_id'],
        type: 'foreign key',
        name: 'cookie_policy_municipality_fk',
        references: {
            table: 'municipality',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    // User-Municipality constraints
    await context.sequelize.query(
        `ALTER TABLE user_municipality
        DROP CONSTRAINT IF EXISTS "user_municipality_municipality_fk";`
    );
    await context.addConstraint('user_municipality', {
        fields: ['municipality_id'],
        type: 'foreign key',
        name: 'user_municipality_municipality_fk',
        references: {
            table: 'municipality',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    // Municipality-DataSource constraints
    await context.sequelize.query(
        `ALTER TABLE municipality_datasource
        DROP CONSTRAINT IF EXISTS "municipality_datasource_municipality_fk";`
    );
    await context.addConstraint('municipality_datasource', {
        fields: ['municipality_id'],
        type: 'foreign key',
        name: 'municipality_datasource_municipality_fk',
        references: {
            table: 'municipality',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE municipality_datasource
        DROP CONSTRAINT IF EXISTS "municipality_datasource_datasource_fk";`
    );
    await context.addConstraint('municipality_datasource', {
        fields: ['datasource_id'],
        type: 'foreign key',
        name: 'municipality_datasource_datasource_fk',
        references: {
            table: 'datasource',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    // DataLayer constraints
    await context.sequelize.query(
        `ALTER TABLE datalayer
        DROP CONSTRAINT IF EXISTS "datalayer_datasource_fk";`
    );
    await context.addConstraint('datalayer', {
        fields: ['datasource_id'],
        type: 'foreign key',
        name: 'datalayer_datasource_fk',
        references: {
            table: 'datasource',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE datalayer
        DROP CONSTRAINT IF EXISTS "datalayer_datalayer_scope_fk";`
    );
    await context.addConstraint('datalayer', {
        fields: ['scope_id'],
        type: 'foreign key',
        name: 'datalayer_datalayer_scope_fk',
        references: {
            table: 'datalayer_scope',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE datalayer
        DROP CONSTRAINT IF EXISTS "datalayer_user_municipality_fk";`
    );
    // await context.addConstraint('datalayer', {
    //     fields: ['owner_id'],
    //     type: 'foreign key',
    //     name: 'datalayer_user_municipality_fk',
    //     references: {
    //         table: 'user_municipality',
    //         field: 'user_id'
    //     },
    //     onDelete: 'CASCADE',
    //     onUpdate: 'CASCADE'
    // });
    
    // DatalayerScope constraints
    await context.sequelize.query(
        `ALTER TABLE datalayer_scope
        DROP CONSTRAINT IF EXISTS "datalayer_scope_municipality_fk";`
    );
    await context.addConstraint('datalayer_scope', {
        fields: ['municipality_id'],
        type: 'foreign key',
        name: 'datalayer_scope_municipality_fk',
        references: {
            table: 'municipality',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    // Map constraints
    await context.sequelize.query(
        `ALTER TABLE map
        DROP CONSTRAINT IF EXISTS "map_user_municipality_fk";`
    );
    // await context.addConstraint('map', {
    //     fields: ['owner_id'],
    //     type: 'foreign key',
    //     name: 'map_user_municipality_fk',
    //     references: {
    //         table: 'user_municipality',
    //         field: 'user_id'
    //     },
    //     onDelete: 'CASCADE',
    //     onUpdate: 'CASCADE'
    // });
    
    // Map-Datalayer constraints
    await context.sequelize.query(
        `ALTER TABLE map_datalayer
        DROP CONSTRAINT IF EXISTS "map_datalayer_map_fk";`
    );
    await context.addConstraint('map_datalayer', {
        fields: ['map_id'],
        type: 'foreign key',
        name: 'map_datalayer_map_fk',
        references: {
            table: 'map',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE map_datalayer
        DROP CONSTRAINT IF EXISTS "map_datalayer_datalayer_fk";`
    );
    await context.addConstraint('map_datalayer', {
        fields: ['datalayer_id'],
        type: 'foreign key',
        name: 'map_datalayer_datalayer_fk',
        references: {
            table: 'datalayer',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    // Plot constraints
    await context.sequelize.query(
        `ALTER TABLE plot
        DROP CONSTRAINT IF EXISTS "plot_datalayer_fk";`
    );
    await context.addConstraint('plot', {
        fields: ['data_layer_id'],
        type: 'foreign key',
        name: 'plot_datalayer_fk',
        references: {
            table: 'datalayer',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE plot
        DROP CONSTRAINT IF EXISTS "plot_user_municipality_fk";`
    );
    // await context.addConstraint('plot', {
    //     fields: ['owner_id'],
    //     type: 'foreign key',
    //     name: 'plot_user_municipality_fk',
    //     references: {
    //         table: 'user_municipality',
    //         field: 'user_id'
    //     },
    //     onDelete: 'CASCADE',
    //     onUpdate: 'CASCADE'
    // });
    
    // Map-Plot constraints
    await context.sequelize.query(
        `ALTER TABLE map_plot
        DROP CONSTRAINT IF EXISTS "map_plot_map_fk";`
    );
    await context.addConstraint('map_plot', {
        fields: ['map_id'],
        type: 'foreign key',
        name: 'map_plot_map_fk',
        references: {
            table: 'map',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE map_plot
        DROP CONSTRAINT IF EXISTS "map_plot_plot_fk";`
    );
    await context.addConstraint('map_plot', {
        fields: ['plot_id'],
        type: 'foreign key',
        name: 'map_plot_plot_fk',
        references: {
            table: 'plot',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    // Report constraints
    await context.sequelize.query(
        `ALTER TABLE report
        DROP CONSTRAINT IF EXISTS "report_map_fk";`
    );
    await context.addConstraint('report', {
        fields: ['map_id'],
        type: 'foreign key',
        name: 'report_map_fk',
        references: {
            table: 'map',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE report
        DROP CONSTRAINT IF EXISTS "report_user_municipality_fk";`
    );
    // await context.addConstraint('report', {
    //     fields: ['owner_id'],
    //     type: 'foreign key',
    //     name: 'report_user_municipality_fk',
    //     references: {
    //         table: 'user_municipality',
    //         field: 'user_id'
    //     },
    //     onDelete: 'CASCADE',
    //     onUpdate: 'CASCADE'
    // });
    
    // SecurityConfiguration constraints
    await context.sequelize.query(
        `ALTER TABLE security_configuration
        DROP CONSTRAINT IF EXISTS "security_configuration_datasource_fk";`
    );
    await context.addConstraint('security_configuration', {
        fields: ['datasource_id'],
        type: 'foreign key',
        name: 'security_configuration_datasource_fk',
        references: {
            table: 'datasource',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE security_configuration
        DROP CONSTRAINT IF EXISTS "security_configuration_security_type_fk";`
    );
    await context.addConstraint('security_configuration', {
        fields: ['security_type_id'],
        type: 'foreign key',
        name: 'security_configuration_security_type_fk',
        references: {
            table: 'security_type',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    // SourceConfiguration constraints
    await context.sequelize.query(
        `ALTER TABLE source_configuration
        DROP CONSTRAINT IF EXISTS "source_configuration_datasource_fk";`
    );
    await context.addConstraint('source_configuration', {
        fields: ['datasource_id'],
        type: 'foreign key',
        name: 'source_configuration_datasource_fk',
        references: {
            table: 'datasource',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
    
    await context.sequelize.query(
        `ALTER TABLE source_configuration
        DROP CONSTRAINT IF EXISTS "source_configuration_source_type_fk";`
    );
    await context.addConstraint('source_configuration', {
        fields: ['source_type_id'],
        type: 'foreign key',
        name: 'source_configuration_source_type_fk',
        references: {
            table: 'source_type',
            field: 'id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
    });
};

export const down = async ({ context }: { context: QueryInterface }) => {
    // Remove all foreign key constraints first
    
    // Cookie policy constraints
    await context.removeConstraint('cookie_policy', 'cookie_policy_cookie_fk');
    await context.removeConstraint('cookie_policy', 'cookie_policy_municipality_fk');
    
    // User-Municipality constraints
    await context.removeConstraint('user_municipality', 'user_municipality_municipality_fk');
    
    // Municipality-DataSource constraints
    await context.removeConstraint('municipality_datasource', 'municipality_datasource_municipality_fk');
    await context.removeConstraint('municipality_datasource', 'municipality_datasource_datasource_fk');
    
    // DataLayer constraints
    await context.removeConstraint('datalayer', 'datalayer_datasource_fk');
    await context.removeConstraint('datalayer', 'datalayer_datalayer_scope_fk');
    await context.removeConstraint('datalayer', 'datalayer_user_municipality_fk');
    
    // DatalayerScope constraints
    await context.removeConstraint('datalayer_scope', 'datalayer_scope_municipality_fk');
    
    // Map constraints
    await context.removeConstraint('map', 'map_user_municipality_fk');
    
    // Map-Datalayer constraints
    await context.removeConstraint('map_datalayer', 'map_datalayer_map_fk');
    await context.removeConstraint('map_datalayer', 'map_datalayer_datalayer_fk');
    
    // Plot constraints
    await context.removeConstraint('plot', 'plot_datalayer_fk');
    await context.removeConstraint('plot', 'plot_user_municipality_fk');
    
    // Map-Plot constraints
    await context.removeConstraint('map_plot', 'map_plot_map_fk');
    await context.removeConstraint('map_plot', 'map_plot_plot_fk');
    
    // Report constraints
    await context.removeConstraint('report', 'report_map_fk');
    await context.removeConstraint('report', 'report_user_municipality_fk');
    
    // SecurityConfiguration constraints
    await context.removeConstraint('security_configuration', 'security_configuration_datasource_fk');
    await context.removeConstraint('security_configuration', 'security_configuration_security_type_fk');
    
    // SourceConfiguration constraints
    await context.removeConstraint('source_configuration', 'source_configuration_datasource_fk');
    await context.removeConstraint('source_configuration', 'source_configuration_source_type_fk');
    
    // Drop tables in reverse order of creation
    await context.dropTable('cookie_policy');
    await context.dropTable('cookie');
    await context.dropTable('source_configuration');
    await context.dropTable('source_type');
    await context.dropTable('security_configuration');
    await context.dropTable('security_type');
    await context.dropTable('report');
    await context.dropTable('map_plot');
    await context.dropTable('plot');
    await context.dropTable('map_datalayer');
    await context.dropTable('map');
    await context.dropTable('datalayer');
    await context.dropTable('datalayer_scope');
    await context.dropTable('user_municipality');
    await context.dropTable('municipality_datasource');
    await context.dropTable('datasource');
    await context.dropTable('municipality');
    
};
