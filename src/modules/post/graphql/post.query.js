import { allPosts, onePosts } from "./post.graphql.services.js";
import {
  allPostsTypeReponse,
  onePostsTypeReponse,
} from "./types/post.types.response.js";
import { onePostRequest } from "./types/post.types.request.js";
import { GraphQLInt, GraphQLObjectType, GraphQLString } from "graphql";
import { isAuthenticated } from "../../../middleware/graphql/Authentication.js";
import { validation } from "../../../middleware/graphql/validation.js";
import { allPostSchema, onePostSchema } from "./post.graphql.validation.js";
import { allMiddleware } from "../../../middleware/graphql/allFunction.js";

// Response Wrapper
const onePostResponseType = new GraphQLObjectType({
  name: "OnePostResponseType",
  fields: {
    success: { type: GraphQLString },
    status: { type: GraphQLInt },
    resaults: { type: onePostsTypeReponse },
  },
});

const allPostsResponseType = new GraphQLObjectType({
  name: "AllPostsResponseType",
  fields: {
    success: { type: GraphQLString },
    status: { type: GraphQLInt },
    resaults: { type: allPostsTypeReponse },
  },
});

// All Query Fields
export const postQuery = {
  onePost: {
    type: onePostResponseType,
    args: onePostRequest,
    // resolve: validation(onePostSchema)(isAuthenticated(["admin"])(onePosts)),
    resolve: allMiddleware(
      onePosts,
      isAuthenticated(["admin"]),
      validation(onePostSchema),
    ),
  },

  allPosts: {
    type: allPostsResponseType,
    // resolve: validation(allPostSchema)(isAuthenticated(["admin"])(allPosts)),
    resolve: allMiddleware(
      allPosts,
      isAuthenticated(["admin"]),
      validation(allPostSchema),
    ),
  },
};
