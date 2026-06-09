const mongoose = require("mongoose");
const ApiError = require("../utils/ApiError");

class BaseRepository {
  constructor(model) {
    if (!model || !model.modelName) {
      throw new Error("BaseRepository requires a Mongoose model");
    }

    this.model = model;
  }

  get modelName() {
    return this.model.modelName;
  }

  hasPath(path) {
    return Boolean(this.model.schema.path(path));
  }

  assertValidObjectId(id, fieldName = "id") {
    if (!mongoose.isValidObjectId(id)) {
      throw ApiError.badRequest(`Invalid ${fieldName}`, { [fieldName]: id });
    }
  }

  withSoftDeleteFilter(filter = {}, options = {}) {
    if (options.includeDeleted || !this.hasPath("isDeleted")) {
      return { ...filter };
    }

    return {
      ...filter,
      isDeleted: { $ne: true }
    };
  }

  applyQueryOptions(query, options = {}) {
    if (options.projection) {
      query.select(options.projection);
    }

    if (options.sort) {
      query.sort(options.sort);
    }

    if (Number.isInteger(options.skip) && options.skip > 0) {
      query.skip(options.skip);
    }

    if (Number.isInteger(options.limit) && options.limit > 0) {
      query.limit(options.limit);
    }

    if (options.populate) {
      const populateItems = Array.isArray(options.populate) ? options.populate : [options.populate];
      populateItems.forEach((item) => query.populate(item));
    }

    if (options.session) {
      query.session(options.session);
    }

    if (options.lean) {
      query.lean({ virtuals: true });
    }

    return query;
  }

  create(payload, options = {}) {
    const documents = Array.isArray(payload) ? payload : [payload];
    return this.model.create(documents, { session: options.session }).then((created) => {
      if (Array.isArray(payload)) {
        return created;
      }

      return created[0];
    });
  }

  insertMany(payload, options = {}) {
    return this.model.insertMany(payload, {
      ordered: options.ordered !== false,
      session: options.session,
      rawResult: options.rawResult === true
    });
  }

  findById(id, options = {}) {
    this.assertValidObjectId(id);
    const filter = this.withSoftDeleteFilter({ _id: id }, options);
    const query = this.model.findOne(filter);
    return this.applyQueryOptions(query, options).exec();
  }

  async requireById(id, options = {}) {
    const document = await this.findById(id, options);

    if (!document) {
      throw ApiError.notFound(`${this.modelName} not found`, { id });
    }

    return document;
  }

  findOne(filter = {}, options = {}) {
    const query = this.model.findOne(this.withSoftDeleteFilter(filter, options));
    return this.applyQueryOptions(query, options).exec();
  }

  find(filter = {}, options = {}) {
    const query = this.model.find(this.withSoftDeleteFilter(filter, options));
    return this.applyQueryOptions(query, options).exec();
  }

  async paginate(filter = {}, options = {}) {
    const page = Math.max(Number(options.page) || 1, 1);
    const limit = Math.min(Math.max(Number(options.limit) || 20, 1), options.maxLimit || 100);
    const skip = (page - 1) * limit;
    const scopedFilter = this.withSoftDeleteFilter(filter, options);

    const [items, total] = await Promise.all([
      this.find(scopedFilter, {
        lean: true,
        ...options,
        skip,
        limit
      }),
      this.model.countDocuments(scopedFilter).session(options.session || null)
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1
      }
    };
  }

  updateById(id, update, options = {}) {
    this.assertValidObjectId(id);
    const filter = this.withSoftDeleteFilter({ _id: id }, options);
    const query = this.model.findOneAndUpdate(filter, update, {
      new: options.new !== false,
      runValidators: options.runValidators !== false,
      context: "query",
      session: options.session
    });
    return this.applyQueryOptions(query, options).exec();
  }

  async requireUpdateById(id, update, options = {}) {
    const document = await this.updateById(id, update, options);

    if (!document) {
      throw ApiError.notFound(`${this.modelName} not found`, { id });
    }

    return document;
  }

  softDeleteById(id, options = {}) {
    if (!this.hasPath("isDeleted")) {
      throw ApiError.badRequest(`${this.modelName} does not support soft delete`);
    }

    const update = {
      $set: {
        isDeleted: true,
        deletedAt: new Date()
      }
    };

    if (this.hasPath("deletedBy") && options.deletedBy) {
      update.$set.deletedBy = options.deletedBy;
    }

    if (this.hasPath("deletionReason") && options.reason) {
      update.$set.deletionReason = options.reason;
    }

    return this.updateById(id, update, {
      ...options,
      includeDeleted: false
    });
  }

  restoreById(id, options = {}) {
    if (!this.hasPath("isDeleted")) {
      throw ApiError.badRequest(`${this.modelName} does not support restore`);
    }

    this.assertValidObjectId(id);

    const update = {
      $set: {
        isDeleted: false
      },
      $unset: {
        deletedAt: "",
        deletedBy: "",
        deletionReason: ""
      }
    };

    const query = this.model.findOneAndUpdate({ _id: id, isDeleted: true }, update, {
      new: true,
      runValidators: true,
      context: "query",
      session: options.session
    });

    return this.applyQueryOptions(query, options).exec();
  }

  hardDeleteById(id, options = {}) {
    this.assertValidObjectId(id);
    return this.model.deleteOne({ _id: id }).session(options.session || null).exec();
  }

  count(filter = {}, options = {}) {
    return this.model.countDocuments(this.withSoftDeleteFilter(filter, options)).session(options.session || null).exec();
  }

  async exists(filter = {}, options = {}) {
    const document = await this.model.exists(this.withSoftDeleteFilter(filter, options)).session(options.session || null);
    return Boolean(document);
  }

  aggregate(pipeline = [], options = {}) {
    const scopedPipeline = [...pipeline];

    if (!options.includeDeleted && this.hasPath("isDeleted")) {
      scopedPipeline.unshift({ $match: { isDeleted: { $ne: true } } });
    }

    const aggregation = this.model.aggregate(scopedPipeline);

    if (options.session) {
      aggregation.session(options.session);
    }

    if (options.allowDiskUse !== false) {
      aggregation.allowDiskUse(true);
    }

    return aggregation.exec();
  }
}

module.exports = BaseRepository;
