import Post from "../../../DB/models/post.model.js";

// values (functions) of resolve key ... business logic
export const allPosts = async (_, args, context) => {
  console.log(context);
  
  const posts = await Post.find();
  return {
    success: true, 
    status: 200,
    resaults :posts
  };
};

export const onePosts = async (_, args) => {
  const { id } = args;
  const post = await Post.findById(id).populate("user");
  return {
    success: true, 
    status: 200,
    resaults :post
  };
};
