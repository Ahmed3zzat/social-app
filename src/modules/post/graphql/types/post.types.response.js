import {
  GraphQLBoolean,
  GraphQLID,
  GraphQLList,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import User from "../../../../DB/models/user.model.js";

// Reusable Image Type
export const imageType = new GraphQLObjectType({
  name: "ImageType",
  fields: {
    secure_url: { type: GraphQLString },
    public_id: { type: GraphQLString },
  },
});

// Profile Picture Type
export const profilePictureType = new GraphQLObjectType({
  name: "ProfilePictureType",
  fields: {
    public_id: { type: GraphQLString },
    secure_url: { type: GraphQLString },
  },
});

// User Type
export const userType = new GraphQLObjectType({
  name: "UserType",
  fields: {
    _id: { type: GraphQLID },
    userName: { type: GraphQLString },
    email: { type: GraphQLString },
    role: { type: GraphQLString },
    provider: { type: GraphQLString },
    profilePicture: { type: profilePictureType },
    coverPictures: { type: new GraphQLList(imageType) },
  },
});

// Post Type
export const onePostsTypeReponse = new GraphQLObjectType({
  name: "PostType",
  fields: {
    text: { type: GraphQLString },
    images: { type: new GraphQLList(imageType) },
    user: { type: userType },
    likes: { type: new GraphQLList(GraphQLID) },
    deletedBy: { type: GraphQLID },
    isDeleted: { type: GraphQLBoolean },
    _id: { type: GraphQLID },
    createdAt: { type: GraphQLString },
    updatedAt: { type: GraphQLString },
  },
});

export const allPostsTypeReponse = new GraphQLList(
  new GraphQLObjectType({
    name: "AllPostType",
    fields: {
      text: { type: GraphQLString },
      images: { type: new GraphQLList(imageType) },
      user: { type: GraphQLID },
      userData: {
        type: userType,
        resolve: async (parent) => {
          const user = await User.findById(parent.user);
          return user;
        },
      },
      likes: { type: new GraphQLList(GraphQLID) },
      deletedBy: { type: GraphQLID },
      isDeleted: { type: GraphQLBoolean },
      _id: { type: GraphQLID },
      createdAt: { type: GraphQLString },
      updatedAt: { type: GraphQLString },
    },
  }),
);
