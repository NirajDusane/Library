// One row for every action and page view, to be read in phpMyAdmin or on the Activity Log page
import { DataTypes, Model } from "sequelize";
import { sequelize } from "../database/db.js";

export class ActivityLog extends Model {
  toJSON() {
    const v = this.get();
    return {
      id: v.id,
      actionType: v.actionType,
      description: v.description,
      // India time, exactly as stored (see services/activityLog.js)
      timestamp: v.timestamp.toISOString().slice(0, 19).replace("T", " "),
      userId: v.userId,
      ...(v.user !== undefined && { user: v.user && { name: v.user.name, email: v.user.email, role: v.user.role } }),
    };
  }
}

ActivityLog.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    actionType: { type: DataTypes.STRING(50), allowNull: false, field: "action_type" },
    description: { type: DataTypes.STRING(500), allowNull: false },
    timestamp: { type: DataTypes.DATE, allowNull: false },
    // 0 = not signed in. Not a foreign key, so a row never depends on the account
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0, field: "user_id" },
  },
  {
    sequelize,
    modelName: "ActivityLog",
    tableName: "activity_logs",
    timestamps: false,
    indexes: [{ fields: ["action_type"] }, { fields: ["user_id"] }, { fields: ["timestamp"] }],
  }
);
